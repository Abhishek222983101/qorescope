/** Rollup ids on the chain are lowercase letters, digits and hyphens. Anything else is rejected before it reaches SQL. */
export const ROLLUP_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
