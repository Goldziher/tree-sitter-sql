# tree-sitter-sql

[![CI](https://github.com/grammar-grove/tree-sitter-sql/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-sql/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for SQL, parsing permissively across dialects, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [DerekStride/tree-sitter-sql](https://github.com/DerekStride/tree-sitter-sql) and detached from its fork network. Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # fail on stale src/ and run the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` or `grammar/`, commit the regenerated `src/` with it, and add a case under `test/corpus/` for every
fix. Never rewrite published history: downstream pins commits by SHA.

The committed `src/` is ready to compile. `mise run generate` runs `tree-sitter generate --abi 14` and then
`scripts/compact-parser.py`, which moves most parse states into the sparse table format so the parser builds for WASM.
Running `tree-sitter generate` alone produces an uncompacted parser that `mise run verify` rejects.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.
