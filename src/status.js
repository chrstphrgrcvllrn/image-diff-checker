// A banner that passes the thresholds but still differs visibly is "review", not a clean match.
export const REVIEW_PX = 2; // % of differing pixels at/above which a passing banner needs a human look

export const statusOf = (i) => (!i.ok ? 'bad' : i.px >= REVIEW_PX ? 'review' : 'ok');
export const LABEL = { ok: 'MATCH', review: 'REVIEW', bad: 'MISMATCH' };
