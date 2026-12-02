// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Attestations} from "../src/Attestations.sol";

/// Stand-in for the pqcKeyStatus precompile at 0x...0a02.
contract MockKeyStatus {
    struct S {
        bool registered;
        uint8 alg;
        bytes pk;
        bool proven;
    }
    mapping(address => S) private s;

    function set(address a, bool registered, uint8 alg, bytes calldata pk, bool proven) external {
        s[a] = S(registered, alg, pk, proven);
    }

    function pqcKeyStatus(address a) external view returns (bool, uint8, bytes memory, bool) {
        S memory x = s[a];
        return (x.registered, x.alg, x.pk, x.proven);
    }
}

/// Stand-in for the pqcVerify precompile at 0x...0a01. Accepts only the exact key and message it was told to expect,
/// so a test fails if the contract passes different bytes than the wallet signed.
contract MockVerify {
    bool public ok;
    bytes32 public pkHash;
    bytes32 public msgHash;

    function configure(bool ok_, bytes calldata pk, bytes calldata message) external {
        ok = ok_;
        pkHash = keccak256(pk);
        msgHash = keccak256(message);
    }

    function pqcVerify(bytes calldata pk, bytes calldata, bytes calldata message) external view returns (bool) {
        return ok && keccak256(pk) == pkHash && keccak256(message) == msgHash;
    }
}

contract AttestationsTest is Test {
    Attestations att;
    address constant VERIFY = address(uint160(0xA01));
    address constant STATUS = address(uint160(0xA02));
    bytes constant PK = hex"1e63aeec8737799f2cd3a2ba56641b512a065f2785c23943e0ec8f7ea88059343aa9bdbb3b9438f8e71403dbdec2472d7b8472cc0d56f12ebf200839fae91814";
    string vectors;

    function setUp() public {
        vm.etch(VERIFY, address(new MockVerify()).code);
        vm.etch(STATUS, address(new MockKeyStatus()).code);
        att = new Attestations();
        vectors = vm.readFile("../packages/core/fixtures/verdict-vectors.json");
    }

    // ───────── helpers ─────────

    function _vec(uint256 i) internal view returns (Attestations.PublishArgs memory a, string memory text, bytes memory signed) {
        string memory k = string.concat(".[", vm.toString(i), "]");
        a.rollupId = vm.parseJsonString(vectors, string.concat(k, ".rollupId"));
        a.batch = uint64(vm.parseUint(vm.parseJsonString(vectors, string.concat(k, ".batch"))));
        a.verdict = keccak256(bytes(vm.parseJsonString(vectors, string.concat(k, ".verdict")))) == keccak256("VALID") ? 1 : 0;
        a.receiptHash = vm.parseJsonBytes32(vectors, string.concat(k, ".receiptHash"));
        a.signer = vm.parseJsonAddress(vectors, string.concat(k, ".signer"));
        a.nonce = uint64(vm.parseUint(vm.parseJsonString(vectors, string.concat(k, ".nonce"))));
        a.issuedAt = uint64(vm.parseUint(vm.parseJsonString(vectors, string.concat(k, ".issuedAt"))));
        a.expiresAt = uint64(vm.parseUint(vm.parseJsonString(vectors, string.concat(k, ".expiresAt"))));
        text = vm.parseJsonString(vectors, string.concat(k, ".text"));
        signed = vm.parseJsonBytes(vectors, string.concat(k, ".signedHex"));
    }

    function _sig() internal pure returns (bytes memory) {
        return new bytes(4627);
    }

    /// Registers `a.signer` with a good key and arms the verifier for exactly this verdict, then jumps to its issue time.
    function _arm(Attestations.PublishArgs memory a) internal {
        MockKeyStatus(STATUS).set(a.signer, true, 1, PK, true);
        MockVerify(VERIFY).configure(true, PK, att.signedBytesOf(a));
        vm.warp(a.issuedAt == 0 ? 1 : a.issuedAt);
    }

    function _args() internal pure returns (Attestations.PublishArgs memory a) {
        a = Attestations.PublishArgs({
            rollupId: "bergwacht-1",
            batch: 5,
            verdict: 1,
            receiptHash: bytes32(uint256(0xabab)),
            signer: address(0x31063c6d94351bD3be58D4dc84F4C5cD5a75FEb2),
            nonce: 0,
            issuedAt: 1_000_000,
            expiresAt: 1_000_600
        });
    }

    function _expectRefusal(Attestations.Refusal code) internal {
        vm.expectRevert(abi.encodeWithSelector(Attestations.Refused.selector, code));
    }

    // ───────── parity with the TypeScript side ─────────

    function test_textAndSignedBytesMatchEveryTypeScriptVector() public view {
        for (uint256 i = 0; i < 5; i++) {
            (Attestations.PublishArgs memory a, string memory text, bytes memory signed) = _vec(i);
            assertEq(att.textOf(a), text, "text differs from the TypeScript vector");
            assertEq(att.signedBytesOf(a), signed, "signed bytes differ from the TypeScript vector");
        }
    }

    /// An independent reference, built from Foundry's own string cheatcodes, must equal the contract's text for any input.
    function testFuzz_textMatchesReference(uint64 batch, uint64 nonce, uint64 issued, uint64 expires, bool valid, bytes32 receipt, address signer) public view {
        Attestations.PublishArgs memory a = Attestations.PublishArgs("some-rollup-7", batch, valid ? 1 : 0, receipt, signer, nonce, issued, expires);
        string memory expected = string.concat(
            "Qorescope verdict v1\nrollup: some-rollup-7\nbatch: ", vm.toString(uint256(batch)),
            "\nverdict: ", valid ? "VALID" : "INVALID",
            "\nreceipt: ", vm.toString(receipt),
            "\nsigner: ", vm.toLowercase(vm.toString(signer)),
            "\nnonce: ", vm.toString(uint256(nonce)),
            "\nissued: ", vm.toString(uint256(issued)),
            "\nexpires: ", vm.toString(uint256(expires))
        );
        assertEq(att.textOf(a), expected);
        assertEq(att.signedBytesOf(a), abi.encodePacked("qorechain-msg-v1|qorechain-diana|", expected));
    }

    // ───────── the happy path ─────────

    function test_publishRecordsAndEmits() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        bytes32 id = att.idOf(a.rollupId, a.batch, a.signer);
        vm.expectEmit(true, true, true, true);
        emit Attestations.VerdictPublished(id, a.rollupId, a.batch, a.verdict, a.receiptHash, a.signer, 0);
        assertEq(att.publish(a, _sig()), id);
        assertEq(att.count(), 1);
        assertEq(att.nonces(a.signer), 1);
        Attestations.Record memory r = att.get(id);
        assertEq(r.rollupId, "bergwacht-1");
        assertEq(r.batch, 5);
        assertEq(r.verdict, 1);
        assertEq(r.signer, a.signer);
        assertEq(r.publishedAt, 1_000_000);
    }

    function test_anyoneCanRelay_theSignatureIsTheAuthority() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        vm.prank(address(0xBEEF)); // a stranger pays the gas
        att.publish(a, _sig());
        assertEq(att.count(), 1);
    }

    function test_invalidVerdictsAreRecordedToo() public {
        Attestations.PublishArgs memory a = _args();
        a.verdict = 0;
        _arm(a);
        att.publish(a, _sig());
        assertEq(att.get(att.idOf(a.rollupId, a.batch, a.signer)).verdict, 0);
    }

    function test_nonceAdvancesSoTheSameSignerCanPublishAgain() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        att.publish(a, _sig());
        a.batch = 6;
        a.nonce = 1;
        _arm(a);
        att.publish(a, _sig());
        assertEq(att.count(), 2);
        assertEq(att.nonces(a.signer), 2);
    }

    // ───────── every refusal, for the right reason, and nothing recorded ─────────

    function test_refuses_badVerdict() public {
        Attestations.PublishArgs memory a = _args();
        a.verdict = 2;
        _arm(a);
        _expectRefusal(Attestations.Refusal.BadVerdict);
        att.publish(a, _sig());
    }

    function test_refuses_badRollupIds() public {
        string[6] memory bad = ["", "Bergwacht-1", "-leading", "has space", "line\nbreak", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"];
        for (uint256 i = 0; i < bad.length; i++) {
            Attestations.PublishArgs memory a = _args();
            a.rollupId = bad[i];
            MockKeyStatus(STATUS).set(a.signer, true, 1, PK, true);
            vm.warp(a.issuedAt);
            _expectRefusal(Attestations.Refusal.BadRollupId);
            att.publish(a, _sig());
        }
    }

    function test_acceptsTheLongestAndOddestValidRollupIds() public {
        string[3] memory ok = ["a", "9-9", "rdk-v328-e2e-mwd5v89d"];
        for (uint256 i = 0; i < ok.length; i++) {
            Attestations.PublishArgs memory a = _args();
            a.rollupId = ok[i];
            a.nonce = uint64(i); // the same signer publishes three times, so the nonce moves each time
            _arm(a);
            att.publish(a, _sig());
        }
        assertEq(att.count(), 3);
    }

    function test_refuses_notYetValid_butToleratesFiveMinutesOfSkew() public {
        Attestations.PublishArgs memory a = _args();
        MockKeyStatus(STATUS).set(a.signer, true, 1, PK, true);
        MockVerify(VERIFY).configure(true, PK, att.signedBytesOf(a));
        vm.warp(a.issuedAt - 301);
        _expectRefusal(Attestations.Refusal.NotYetValid);
        att.publish(a, _sig());
        vm.warp(a.issuedAt - 300);
        att.publish(a, _sig());
        assertEq(att.count(), 1);
    }

    function test_refuses_expired_butAcceptsTheLastSecond() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        vm.warp(a.expiresAt + 1);
        _expectRefusal(Attestations.Refusal.Expired);
        att.publish(a, _sig());
        vm.warp(a.expiresAt);
        att.publish(a, _sig());
    }

    function test_refuses_wrongNonce() public {
        Attestations.PublishArgs memory a = _args();
        a.nonce = 1;
        _arm(a);
        _expectRefusal(Attestations.Refusal.BadNonce);
        att.publish(a, _sig());
    }

    function test_refuses_replayOfAPublishedVerdict() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        att.publish(a, _sig());
        _expectRefusal(Attestations.Refusal.BadNonce); // the nonce moved on, so an exact replay stops here
        att.publish(a, _sig());
    }

    function test_refuses_secondVerdictForTheSameBatchBySameSigner() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        att.publish(a, _sig());
        a.nonce = 1; // a fresh nonce, but the same (rollup, batch, signer)
        a.verdict = 0;
        _arm(a);
        _expectRefusal(Attestations.Refusal.AlreadyPublished);
        att.publish(a, _sig());
    }

    function test_refuses_unregisteredKey() public {
        Attestations.PublishArgs memory a = _args();
        MockVerify(VERIFY).configure(true, PK, att.signedBytesOf(a));
        vm.warp(a.issuedAt);
        _expectRefusal(Attestations.Refusal.KeyNotRegistered);
        att.publish(a, _sig());
    }

    function test_refuses_wrongAlgorithm() public {
        Attestations.PublishArgs memory a = _args();
        MockKeyStatus(STATUS).set(a.signer, true, 2, PK, true);
        MockVerify(VERIFY).configure(true, PK, att.signedBytesOf(a));
        vm.warp(a.issuedAt);
        _expectRefusal(Attestations.Refusal.WrongAlgorithm);
        att.publish(a, _sig());
    }

    function test_refuses_keyWithoutProofOfPossession() public {
        Attestations.PublishArgs memory a = _args();
        MockKeyStatus(STATUS).set(a.signer, true, 1, PK, false);
        MockVerify(VERIFY).configure(true, PK, att.signedBytesOf(a));
        vm.warp(a.issuedAt);
        _expectRefusal(Attestations.Refusal.PossessionNotProven);
        att.publish(a, _sig());
    }

    function test_refuses_signatureTheVerifierRejects() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        MockVerify(VERIFY).configure(false, PK, att.signedBytesOf(a));
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(a, _sig());
    }

    function test_refuses_signatureOfTheWrongLength() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(a, new bytes(4626));
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(a, new bytes(4628));
    }

    /// The signer signed a text differing in one byte (here: the batch number) from what the caller presents.
    function test_refuses_whenOneSignedByteDiffersFromThePresentedArguments() public {
        Attestations.PublishArgs memory signedByWallet = _args();
        _arm(signedByWallet);
        Attestations.PublishArgs memory presented = _args();
        presented.batch = 6; // relayer tries to attach the signature to another batch
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(presented, _sig());
        presented = _args();
        presented.verdict = 0; // or flip the verdict
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(presented, _sig());
        presented = _args();
        presented.receiptHash = bytes32(uint256(0xabac)); // or swap the receipt
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(presented, _sig());
    }

    function test_refuses_signatureByADifferentKeyThanTheRegisteredOne() public {
        Attestations.PublishArgs memory a = _args();
        MockKeyStatus(STATUS).set(a.signer, true, 1, PK, true);
        MockVerify(VERIFY).configure(true, hex"deadbeef", att.signedBytesOf(a)); // verifier only accepts another key
        vm.warp(a.issuedAt);
        _expectRefusal(Attestations.Refusal.BadSignature);
        att.publish(a, _sig());
    }

    function test_refuses_whenTheKeyStatusPrecompileIsAbsent() public {
        vm.etch(STATUS, hex""); // no code at 0x...0a02
        Attestations.PublishArgs memory a = _args();
        vm.warp(a.issuedAt);
        _expectRefusal(Attestations.Refusal.PrecompileUnavailable);
        att.publish(a, _sig());
    }

    function test_aRefusalLeavesNoTrace() public {
        Attestations.PublishArgs memory a = _args();
        _arm(a);
        MockVerify(VERIFY).configure(false, PK, att.signedBytesOf(a));
        vm.expectRevert();
        att.publish(a, _sig());
        assertEq(att.count(), 0);
        assertEq(att.nonces(a.signer), 0);
        assertEq(att.get(att.idOf(a.rollupId, a.batch, a.signer)).publishedAt, 0);
    }

    // ───────── what makes the Verified checks pass ─────────

    function test_precompileAddressesAreInTheRuntimeCode() public view {
        assertEq(att.PQC_VERIFY(), address(uint160(0xA01)));
        assertEq(att.PQC_KEY_STATUS(), address(uint160(0xA02)));
        bytes memory code = address(att).code;
        assertTrue(_contains(code, hex"0000000000000000000000000000000000000a01"), "runtime code lacks the pqcVerify address");
        assertTrue(_contains(code, hex"0000000000000000000000000000000000000a02"), "runtime code lacks the pqcKeyStatus address");
    }

    function _contains(bytes memory hay, bytes memory needle) internal pure returns (bool) {
        if (needle.length > hay.length) return false;
        for (uint256 i = 0; i + needle.length <= hay.length; i++) {
            bool hit = true;
            for (uint256 j = 0; j < needle.length; j++) {
                if (hay[i + j] != needle[j]) {
                    hit = false;
                    break;
                }
            }
            if (hit) return true;
        }
        return false;
    }
}
