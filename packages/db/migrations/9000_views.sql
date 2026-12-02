create or replace view current_ratings as
select distinct on (rollup_id) id, rollup_id, computed_at, method_version, stage, score, grade, petals, track, missing_for_next, inputs_hash
from ratings
order by rollup_id, computed_at desc, id desc;
