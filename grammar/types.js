import { make_keyword, comma_list, paren_list, wrapped_in_parenthesis } from "./helpers.js";

export default {
  // right: brackets after a type belong to the type, a::int[] is no subscript of a::int
  _type: ($) =>
    prec.right(
      seq(
        choice(
          $.array_type,
          $.keyword_boolean,
          $.bit,
          $.binary,
          $.varbinary,
          $.keyword_image,

          $.keyword_smallserial,
          $.keyword_serial,
          $.keyword_bigserial,

          $.tinyint,
          $.smallint,
          $.mediumint,
          $.int,
          $.bigint,
          $.decimal,
          $.numeric,
          $.double,
          $.float,

          $.keyword_money,
          $.keyword_smallmoney,

          $.char,
          $.varchar,
          $.nchar,
          $.nvarchar,
          $.numeric,
          $.keyword_string,
          $.keyword_text,

          $.keyword_uuid,

          $.keyword_json,
          $.keyword_jsonb,
          $.keyword_xml,

          $.keyword_bytea,
          $.keyword_inet,

          $.enum,

          $.keyword_date,
          $.datetime,
          $.keyword_datetime2,
          $.datetimeoffset,
          $.keyword_smalldatetime,
          $.time,
          $.timestamp,
          $.timestamptz,
          $.keyword_interval,

          $.keyword_geometry,
          $.keyword_geography,
          $.keyword_box2d,
          $.keyword_box3d,

          $.keyword_oid,
          $.keyword_name,
          $.keyword_regclass,
          $.keyword_regnamespace,
          $.keyword_regproc,
          $.keyword_regtype,

          field("custom_type", $.object_reference),
        ),
        optional($.array_size_definition),
      ),
    ),

  // `<>` is a token of its own here and leads only to a token the scanner never produces:
  // read as `<` `>`, recovery inserts an identifier that no tree walk can see
  array_type: ($) =>
    seq(
      $.keyword_array,
      optional(
        choice(seq("<", field("element_type", $._type), ">"), seq(choice("<>", $._spaced_angles), $._unscanned)),
      ),
    ),

  // `< >` is one token for the same reason as `<>`
  _spaced_angles: (_) => token(/<\s+>/),

  array_size_definition: ($) =>
    prec.left(choice(seq($.keyword_array, optional($._array_size_definition)), repeat1($._array_size_definition))),

  _array_size_definition: ($) => seq("[", optional(field("size", alias($._integer, $.literal))), "]"),

  tinyint: ($) => unsigned_type($, parametric_type($, $.keyword_tinyint)),
  smallint: ($) => unsigned_type($, parametric_type($, $.keyword_smallint)),
  mediumint: ($) => unsigned_type($, parametric_type($, $.keyword_mediumint)),
  int: ($) => unsigned_type($, parametric_type($, $.keyword_int)),
  bigint: ($) => unsigned_type($, parametric_type($, $.keyword_bigint)),

  bit: ($) =>
    choice(
      $.keyword_bit,
      seq($.keyword_bit, prec(0, parametric_type($, $.keyword_varying, $._precision_params))),
      prec(1, parametric_type($, $.keyword_bit, $._precision_params)),
    ),

  binary: ($) => parametric_type($, $.keyword_binary, $._precision_params),
  varbinary: ($) => parametric_type($, $.keyword_varbinary, $._precision_params),

  // TODO: should qualify against /\\b(0?[1-9]|[1-4][0-9]|5[0-4])\\b/g
  float: ($) => unsigned_type($, parametric_type($, $.keyword_float, $._precision_scale_params)),

  double: ($) =>
    choice(
      make_keyword("float8"),
      unsigned_type($, parametric_type($, $.keyword_double, $._precision_scale_params)),
      unsigned_type($, parametric_type($, seq($.keyword_double, $.keyword_precision), $._precision_scale_params)),
      unsigned_type($, parametric_type($, $.keyword_real, $._precision_scale_params)),
    ),

  decimal: ($) => parametric_type($, $.keyword_decimal, $._precision_scale_params),
  numeric: ($) => parametric_type($, $.keyword_numeric, $._precision_scale_params),
  char: ($) => parametric_type($, $.keyword_char),
  varchar: ($) => parametric_type($, $.keyword_varchar),
  nchar: ($) => parametric_type($, $.keyword_nchar),
  nvarchar: ($) => parametric_type($, $.keyword_nvarchar),

  _unsigned_suffix: ($) => choice(seq($.keyword_unsigned, optional($.keyword_zerofill)), $.keyword_zerofill),
  _size_params: ($) => wrapped_in_parenthesis(field("size", alias($._natural_number, $.literal))),
  _precision_params: ($) => wrapped_in_parenthesis(field("precision", alias($._natural_number, $.literal))),
  _precision_scale_params: ($) =>
    wrapped_in_parenthesis(
      seq(
        field("precision", alias($._natural_number, $.literal)),
        optional(seq(",", field("scale", alias($._natural_number, $.literal)))),
      ),
    ),

  _include_time_zone: ($) => seq(choice($.keyword_with, $.keyword_without), $.keyword_time, $.keyword_zone),
  datetime: ($) => parametric_type($, $.keyword_datetime),
  datetimeoffset: ($) => parametric_type($, $.keyword_datetimeoffset),
  time: ($) => seq(parametric_type($, $.keyword_time), optional($._include_time_zone)),
  timestamp: ($) => seq(parametric_type($, $.keyword_timestamp), optional($._include_time_zone)),
  timestamptz: ($) => parametric_type($, $.keyword_timestamptz),

  enum: ($) => seq($.keyword_enum, paren_list(field("value", alias($._literal_string, $.literal)), true)),

  array: ($) =>
    choice(
      seq(optional($.keyword_array), "[", comma_list($._expression), "]"),
      seq($.keyword_array, "(", $._dml_read, ")"),
    ),
};

function unsigned_type($, type) {
  return choice(seq($.keyword_unsigned, type), seq(type, optional($._unsigned_suffix)));
}

// The parameter lists are hidden rules so that every type shares their parse states:
// written inline, each type keyword gets its own copy and the parse table overflows.
function parametric_type($, type, params = $._size_params) {
  return prec.right(1, choice(type, seq(type, params)));
}
