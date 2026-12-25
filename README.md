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

## Coverage and limitations

A permissive grammar for the common core of the dialects, not a full grammar of any of them.

- Many dialect statements are not parsed: procedural blocks (PL/SQL, T-SQL, BigQuery scripting), `GO`, `/` and
  `DELIMITER`, and much of `SHOW`, `DESCRIBE`, `GRANT`, `COPY INTO` and vendor DDL. The reason is size: the compacted
  `src/parser.c` is within 1% of the 48 MiB that `mise run verify` allows, so adding statements means first shrinking
  the grammar.
- Also not parsed: T-SQL `[bracketed names]` (read as an array) and `#temp` names, `WHERE` without `FROM`, `substring(x FROM 1 FOR 2)`, and
  `trim(BOTH x FROM y)`.
- A block comment whose nesting is never closed is scanned to the end of the file before it ends at its first `*/`,
  so a file holding very many of them parses in quadratic time.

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

The committed `src/` is ready to compile. `mise run generate` runs `tree-sitter generate --abi 15` and then
`scripts/compact-parser.py`, which moves most parse states into the sparse table format so the parser builds for WASM.
Running `tree-sitter generate` alone produces an uncompacted parser that `mise run verify` rejects.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.
