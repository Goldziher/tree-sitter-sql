#include "tree_sitter/array.h"
#include "tree_sitter/parser.h"
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <wctype.h>

enum TokenType {
  DOLLAR_QUOTED_STRING_START_TAG,
  DOLLAR_QUOTED_STRING_END_TAG,
  DOLLAR_QUOTED_STRING,
  MARGINALIA,
};

typedef Array(int32_t) Tag;

// The open dollar quote is kept as the length and hash of its tag, so a tag of any length fits the
// serialization buffer. `length` is 0 outside a dollar quote.
typedef struct {
  uint32_t length;
  uint64_t hash;
} LexerState;

void *tree_sitter_sql_external_scanner_create() {
  return calloc(1, sizeof(LexerState));
}

void tree_sitter_sql_external_scanner_destroy(void *payload) {
  free(payload);
}

// Reads `$...$` into `tag`.
static bool scan_dollar_string_tag(TSLexer *lexer, Tag *tag) {
  if (lexer->lookahead != '$') {
    return false;
  }
  array_push(tag, '$');
  lexer->advance(lexer, false);

  while (lexer->lookahead != '$' && !iswspace(lexer->lookahead) && !lexer->eof(lexer)) {
    array_push(tag, lexer->lookahead);
    lexer->advance(lexer, false);
  }

  if (lexer->lookahead != '$') {
    return false;
  }
  array_push(tag, '$');
  lexer->advance(lexer, false);
  return true;
}

// FNV-1a over the code points.
static uint64_t tag_hash(const Tag *tag) {
  uint64_t hash = 14695981039346656037ULL;
  for (uint32_t i = 0; i < tag->size; i++) {
    hash = (hash ^ (uint32_t)tag->contents[i]) * 1099511628211ULL;
  }
  return hash;
}

static bool is_open_tag(const LexerState *state, const Tag *tag) {
  return state->length == tag->size && state->hash == tag_hash(tag);
}

// A block comment, from its `/`. Comments nest as in PostgreSQL; when the nesting is never closed, the comment
// ends at the first `*/` as in the dialects that do not nest.
static bool scan_block_comment(TSLexer *lexer) {
  lexer->advance(lexer, false);
  if (lexer->lookahead != '*') {
    return false;
  }
  lexer->advance(lexer, false);

  uint32_t depth = 1;
  bool closed_once = false;
  while (!lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    lexer->advance(lexer, false);
    if (c == '*' && lexer->lookahead == '/') {
      lexer->advance(lexer, false);
      depth--;
      if (depth == 0 || !closed_once) {
        lexer->mark_end(lexer);
        closed_once = true;
      }
      if (depth == 0) {
        return true;
      }
    } else if (c == '/' && lexer->lookahead == '*') {
      lexer->advance(lexer, false);
      depth++;
    }
  }
  return closed_once;
}

static bool scan_dollar_quote(LexerState *state, TSLexer *lexer, const bool *valid_symbols, Tag *tag) {
  if (valid_symbols[DOLLAR_QUOTED_STRING_START_TAG] && state->length == 0) {
    if (!scan_dollar_string_tag(lexer, tag)) {
      return false;
    }
    state->length = tag->size;
    state->hash = tag_hash(tag);
    lexer->result_symbol = DOLLAR_QUOTED_STRING_START_TAG;
    return true;
  }

  if (valid_symbols[DOLLAR_QUOTED_STRING_END_TAG] && state->length > 0) {
    if (!scan_dollar_string_tag(lexer, tag) || !is_open_tag(state, tag)) {
      return false;
    }
    state->length = 0;
    state->hash = 0;
    lexer->result_symbol = DOLLAR_QUOTED_STRING_END_TAG;
    return true;
  }

  if (valid_symbols[DOLLAR_QUOTED_STRING]) {
    if (!scan_dollar_string_tag(lexer, tag) || is_open_tag(state, tag)) {
      return false;
    }

    // A tag has '$' only at its ends, so after a mismatch the match can only
    // restart at the current character, and only if that is a '$'.
    uint32_t matched = 0;
    while (matched < tag->size && !lexer->eof(lexer)) {
      matched = lexer->lookahead == tag->contents[matched] ? matched + 1 : lexer->lookahead == '$';
      lexer->advance(lexer, false);
    }
    if (matched < tag->size) {
      return false;
    }
    lexer->mark_end(lexer);
    lexer->result_symbol = DOLLAR_QUOTED_STRING;
    return true;
  }

  return false;
}

bool tree_sitter_sql_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  while (iswspace(lexer->lookahead)) lexer->advance(lexer, true);

  if (valid_symbols[MARGINALIA] && lexer->lookahead == '/') {
    lexer->result_symbol = MARGINALIA;
    return scan_block_comment(lexer);
  }

  Tag tag = array_new();
  bool found = scan_dollar_quote((LexerState *)payload, lexer, valid_symbols, &tag);
  array_delete(&tag);
  return found;
}

unsigned tree_sitter_sql_external_scanner_serialize(void *payload, char *buffer) {
  LexerState *state = (LexerState *)payload;
  if (state->length == 0) {
    return 0;
  }
  memcpy(buffer, &state->length, sizeof(state->length));
  memcpy(buffer + sizeof(state->length), &state->hash, sizeof(state->hash));
  return sizeof(state->length) + sizeof(state->hash);
}

void tree_sitter_sql_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  LexerState *state = (LexerState *)payload;
  state->length = 0;
  state->hash = 0;
  if (length == sizeof(state->length) + sizeof(state->hash)) {
    memcpy(&state->length, buffer, sizeof(state->length));
    memcpy(&state->hash, buffer + sizeof(state->length), sizeof(state->hash));
  }
}
