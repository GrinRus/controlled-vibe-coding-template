# LLM Discussion Summary Example

## Provenance

This is a constructed template example, not a production incident or saved-search implementation.

## Raw Idea

The template brief generator cannot accept explicit constraints and non-goals from its public CLI.
Use a saved-search feature brief as demo content while improving that generator behavior.

## Discussion Outcome

The implemented slice is template-native: support repeated `--constraint` and `--non-goal` flags in
`node src/cli.mjs brief`. The saved-search scenario remains input data and is not decomposed into a
CLI feature.

## Trade-Offs

| Option | Benefit | Cost | Decision |
| --- | --- | --- | --- |
| Add CLI flags | Real template change, small, easy to verify. | Does not implement a dashboard feature. | Use first. |
| Add a fake dashboard | Looks closer to the saved-search product idea. | Makes the template heavier and less portable. | Reject. |
| Add persistence or sharing | More realistic product behavior. | Outside starter-kit scope. | Non-goal. |

## Acceptance Ideas

- User can pass multiple `--constraint` flags.
- User can pass multiple `--non-goal` flags.
- Generated markdown includes those fields under the correct sections.
- Existing default constraints and non-goals still work when flags are omitted.
- Live E2E proves the public CLI path.
- Quality assessment checks traceability, completeness, maintainability, and evidence strength.
