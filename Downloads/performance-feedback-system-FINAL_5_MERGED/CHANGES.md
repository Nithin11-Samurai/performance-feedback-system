# Changes in this delta package

Two files. No backend changes, no new dependencies.

## Meaningful sentences instead of bare badges

The "Feedback breakdown" section was showing something like:

    Self-Awareness           avg 2/5
    [Sometimes]
    "ok"

Now it reads as an actual sentence, built from the category's question
and the level the reviewer picked:

    Self-Awareness           avg 2/5
    Sometimes draws on their strengths to stay calm under pressure and
    learn from tough situations. They added: "ok"

This is deterministic (a template per category, not an AI call) so it
renders instantly with no added latency or API cost — the AI-generated
"Generate with AI" button in HR Curated Summary is still there for the
actual cross-reviewer synthesis; this just makes each individual raw
response readable on its own while HR is scanning through them.

New file: `frontend/src/utils/feedbackNarrative.js` — one template per
category, easy to reword if you want a different tone.
