# Semantic Engine Rules

> Note: the shipped engine in `proximo/engine/` is an explainable, pre-computed similarity engine (see `proximo/docs/SIMILARITY_ENGINE.md`). The principles below still apply; wherever they say "embedding", read "pre-computed similarity data in the pack". The sentence-embedding implementation lives only on the `archive/legacy-layout` branch.

## Core Principle

Everything exists in one shared semantic embedding space. Players are not guessing "entities," they are guessing ideas.

## Embedding Strategy

- Pre-compute all embeddings (no real-time embedding)
- Use consistent sentence-embedding model
- Store vectors in vector index
- One vector per concept

## Document Quality

- Curate clean canonical text
- Consistency matters more than volume
- Include rich contextual information
- Examples: "Michael Jordan, NBA shooting guard, Chicago Bulls, red and black uniforms, six championships, 1990s dynasty..."

## Similarity Scoring

1. Embed the guessed concept
2. Compute cosine similarity to hidden athlete
3. Rank the similarity against all concepts
4. Return rank to player

**Important**: Ranks feel better than raw similarity scores.

## Data Quality Rules

- No duplicate concepts
- All concepts must have canonical text
- All concepts must have embeddings
- Aliases must resolve correctly
- Keep the data clean (see `proximo/docs/DATA_ARCHITECTURE.md` and `npm run data:validate`)

## Performance

- Cache rankings per day
- No real-time retraining
- Pre-compute what you can
- Monitor embedding staleness (see `proximo/docs/DATA_FRESHNESS.md`)

## Testing

- Always test similarity calculations
- Verify golden set rankings
- Check for NaN or invalid scores
- Ensure concept coverage is complete
