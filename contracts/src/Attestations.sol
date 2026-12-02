// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Attestations
/// @notice Qorescope's public record of post-quantum signed verdicts about rollup settlement batches.
///
/// A verdict is a short text ("Qorescope verdict v1 ...") naming a rollup, a batch, VALID or INVALID, the SHA-style
/// hash of the settlement receipt the signer checked, and the signer. The signer signs it with their ML-DSA-87 key
/// through QoreX. Anyone (in practice Qorescope's relayer, which pays the gas) may call `publish`; the contract does
/// not trust the caller. It
///   1. rebuilds the exact bytes the wallet signed ("qorechain-msg-v1|" + chain id + "|" + text) from the structured
///      arguments, so the caller cannot present one text and a signature over another;
///   2. reads the signer's key from the chain through the pqcKeyStatus precompile and requires it to be registered,
///      to be ML-DSA-87, and to have its possession proven;
///   3. checks the signature with the pqcVerify precompile;
///   4. only then records the verdict.
///
/// What the contract does NOT do: it cannot re-check that the receipt hash matches chain state. The verdict is a signed
/// claim; the receipt hash lets anyone re-verify it (see /verify and `pnpm verify`).
///
/// The text format is specified in docs/03-SYSTEM/CANON.md §5 and mirrored in packages/core/src/verdict.ts. Both are
/// tested against packages/core/fixtures/verdict-vectors.json.
contract Attestations {
    /// @notice Why `publish` refused. Returned inside `Refused(code)` so clients can say exactly what went wrong.
    enum Refusal {
        None,
        Expired,
        NotYetValid,
        BadNonce,
        KeyNotRegistered,
        PossessionNotProven,
        WrongAlgorithm,
        BadSignature,
        AlreadyPublished,
        BadVerdict,
        BadRollupId,
        PrecompileUnavailable
    }

    error Refused(Refusal code);

    struct PublishArgs {
        string rollupId;
        uint64 batch;
        uint8 verdict; // 0 = INVALID, 1 = VALID
        bytes32 receiptHash;
        address signer;
        uint64 nonce;
        uint64 issuedAt;
        uint64 expiresAt;
    }

    struct Record {
        string rollupId;
        uint64 batch;
        uint8 verdict;
        bytes32 receiptHash;
        address signer;
        uint64 nonce;
        uint64 issuedAt;
        uint64 publishedAt;
        uint64 blockNumber;
    }

    event VerdictPublished(
        bytes32 indexed id,
        string rollupId,
        uint64 indexed batch,
        uint8 verdict,
        bytes32 receiptHash,
        address indexed signer,
        uint64 nonce
    );

    /// @dev Precompile addresses are immutables so the full 20-byte addresses appear in the deployed runtime code.
    address public immutable PQC_VERIFY;
    address public immutable PQC_KEY_STATUS;

    uint8 public constant ML_DSA_87 = 1;
    uint256 public constant ML_DSA_87_SIGNATURE_LENGTH = 4627;
    /// @dev Clock skew allowed between the signer's wallet and the chain.
    uint64 public constant SKEW = 300;
    string public constant CHAIN_ID = "qorechain-diana";
    string private constant MSG_DOMAIN = "qorechain-msg-v1|";

    mapping(address => uint64) public nonces;
    mapping(bytes32 => Record) private _records;
    uint256 public count;

    constructor() {
        PQC_VERIFY = 0x0000000000000000000000000000000000000a01;
        PQC_KEY_STATUS = 0x0000000000000000000000000000000000000a02;
    }

    /// @notice Record a verdict signed by `a.signer`. Reverts with `Refused(code)`; never records on failure.
    /// @param a The structured verdict.
    /// @param signature The signer's ML-DSA-87 signature (4,627 bytes) over `signedBytesOf(a)`.
    /// @return id keccak256(abi.encode(rollupId, batch, signer)).
    function publish(PublishArgs calldata a, bytes calldata signature) external returns (bytes32 id) {
        if (a.verdict > 1) revert Refused(Refusal.BadVerdict);
        if (!_validRollupId(bytes(a.rollupId))) revert Refused(Refusal.BadRollupId);
        if (block.timestamp + SKEW < a.issuedAt) revert Refused(Refusal.NotYetValid);
        if (block.timestamp > a.expiresAt) revert Refused(Refusal.Expired);
        if (a.nonce != nonces[a.signer]) revert Refused(Refusal.BadNonce);
        id = idOf(a.rollupId, a.batch, a.signer);
        if (_records[id].publishedAt != 0) revert Refused(Refusal.AlreadyPublished);

        bytes memory pubkey = _requireKey(a.signer);

        if (signature.length != ML_DSA_87_SIGNATURE_LENGTH) revert Refused(Refusal.BadSignature);
        if (!_verify(pubkey, signature, signedBytesOf(a))) revert Refused(Refusal.BadSignature);

        // Effects after every external check. The precompile calls above are staticcalls, so there is no re-entry.
        nonces[a.signer] = a.nonce + 1;
        _records[id] = Record({
            rollupId: a.rollupId,
            batch: a.batch,
            verdict: a.verdict,
            receiptHash: a.receiptHash,
            signer: a.signer,
            nonce: a.nonce,
            issuedAt: a.issuedAt,
            publishedAt: uint64(block.timestamp),
            blockNumber: uint64(block.number)
        });
        unchecked {
            count++;
        }
        emit VerdictPublished(id, a.rollupId, a.batch, a.verdict, a.receiptHash, a.signer, a.nonce);
    }

    // ───────────────────────── views ─────────────────────────

    function get(bytes32 id) external view returns (Record memory) {
        return _records[id];
    }

    function idOf(string memory rollupId, uint64 batch, address signer) public pure returns (bytes32) {
        return keccak256(abi.encode(rollupId, batch, signer));
    }

    /// @notice The verdict text the signer sees and signs (CANON §5). Clients compare this with their own copy.
    function textOf(PublishArgs memory a) public pure returns (string memory) {
        return string.concat(
            "Qorescope verdict v1\nrollup: ",
            a.rollupId,
            "\nbatch: ",
            _u(a.batch),
            "\nverdict: ",
            a.verdict == 1 ? "VALID" : "INVALID",
            "\nreceipt: 0x",
            _hex(abi.encodePacked(a.receiptHash)),
            "\nsigner: 0x",
            _hex(abi.encodePacked(a.signer)),
            "\nnonce: ",
            _u(a.nonce),
            "\nissued: ",
            _u(a.issuedAt),
            "\nexpires: ",
            _u(a.expiresAt)
        );
    }

    /// @notice The exact bytes `pqcVerify` is given: "qorechain-msg-v1|" + chain id + "|" + text.
    function signedBytesOf(PublishArgs memory a) public pure returns (bytes memory) {
        return abi.encodePacked(MSG_DOMAIN, CHAIN_ID, "|", textOf(a));
    }

    // ───────────────────────── precompiles ─────────────────────────

    /// @dev pqcKeyStatus(address) returns (bool registered, uint8 algorithmId, bytes pubkey, bool possessionProven).
    ///      Low-level staticcall: precompile addresses carry no code, so a high-level call would fail its code-size check.
    function _requireKey(address signer) private view returns (bytes memory pubkey) {
        (bool ok, bytes memory ret) = PQC_KEY_STATUS.staticcall(abi.encodeWithSignature("pqcKeyStatus(address)", signer));
        // Four head words plus the key's length word: 5 words even when the key is empty (an unregistered account).
        if (!ok || ret.length < 5 * 32) revert Refused(Refusal.PrecompileUnavailable);
        (bool registered, uint8 algorithmId, bytes memory key, bool proven) = abi.decode(ret, (bool, uint8, bytes, bool));
        if (!registered) revert Refused(Refusal.KeyNotRegistered);
        if (algorithmId != ML_DSA_87) revert Refused(Refusal.WrongAlgorithm);
        if (!proven) revert Refused(Refusal.PossessionNotProven);
        return key;
    }

    function _verify(bytes memory pubkey, bytes calldata signature, bytes memory message) private view returns (bool) {
        (bool ok, bytes memory ret) =
            PQC_VERIFY.staticcall(abi.encodeWithSignature("pqcVerify(bytes,bytes,bytes)", pubkey, signature, message));
        if (!ok) revert Refused(Refusal.PrecompileUnavailable);
        return ret.length >= 32 && abi.decode(ret, (bool));
    }

    // ───────────────────────── text helpers ─────────────────────────

    /// @dev Lowercase letters, digits and hyphens, 1 to 64 characters, not starting with a hyphen. This keeps a
    ///      newline or any other control character out of the signed text.
    function _validRollupId(bytes memory s) private pure returns (bool) {
        uint256 n = s.length;
        if (n == 0 || n > 64) return false;
        for (uint256 i = 0; i < n; i++) {
            bytes1 c = s[i];
            bool digit = c >= 0x30 && c <= 0x39;
            bool lower = c >= 0x61 && c <= 0x7a;
            bool hyphen = c == 0x2d && i != 0;
            if (!(digit || lower || hyphen)) return false;
        }
        return true;
    }

    function _u(uint256 v) private pure returns (string memory) {
        if (v == 0) return "0";
        uint256 len;
        for (uint256 t = v; t != 0; t /= 10) len++;
        bytes memory b = new bytes(len);
        while (v != 0) {
            b[--len] = bytes1(uint8(48 + (v % 10)));
            v /= 10;
        }
        return string(b);
    }

    function _hex(bytes memory data) private pure returns (string memory) {
        bytes16 digits = "0123456789abcdef";
        bytes memory out = new bytes(data.length * 2);
        for (uint256 i = 0; i < data.length; i++) {
            out[2 * i] = digits[uint8(data[i]) >> 4];
            out[2 * i + 1] = digits[uint8(data[i]) & 0x0f];
        }
        return string(out);
    }
}
