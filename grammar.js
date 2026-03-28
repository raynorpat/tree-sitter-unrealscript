/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// Case-insensitive keyword helper
function ci(word) {
  return new RegExp(
    word
      .split('')
      .map(c => `[${c.toLowerCase()}${c.toUpperCase()}]`)
      .join('')
  );
}

function kw(word) {
  return alias(ci(word), word);
}

module.exports = grammar({
  name: 'unrealscript',

  extras: $ => [
    /\s/,
    $.comment,
    $.line_comment,
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(
      $.class_declaration,
      repeat($._top_level_declaration),
    ),

    class_declaration: $ => seq(
      kw('class'),
      field('name', $.identifier),
      optional(seq(
        choice(kw('extends'), kw('expands')),
        field('parent', $.package_identifier),
      )),
      repeat($._class_modifier),
      ';',
    ),

    _class_modifier: $ => choice(
      kw('abstract'),
      kw('native'),
      kw('nativereplication'),
      kw('safereplace'),
      kw('perobjectconfig'),
      kw('transient'),
      kw('noexport'),
      kw('exportstructs'),
      kw('collapsecategories'),
      kw('dontcollapsecategories'),
      kw('placeable'),
      kw('notplaceable'),
      kw('editinlinenew'),
      kw('noteditinlinenew'),
      seq(kw('within'), $.package_identifier),
      seq(kw('dependson'), '(', $.package_identifier, ')'),
      seq(kw('config'), optional(seq('(', $.identifier, ')'))),
      seq(kw('hidecategories'), '(', $.identifier_list, ')'),
      seq(kw('showcategories'), '(', $.identifier_list, ')'),
    ),

    identifier_list: $ => seq(
      $.identifier,
      repeat(seq(',', $.identifier)),
    ),

    _top_level_declaration: $ => choice(
      $.var_declaration,
      $.const_declaration,
      $.enum_declaration,
      $.struct_declaration,
      $.function_declaration,
      $.state_declaration,
      $.replication_block,
      $.defaultproperties_block,
      $.preprocessor_directive,
    ),

    // Variable declarations
    var_declaration: $ => seq(
      kw('var'),
      optional($.config_group),
      repeat($._var_modifier),
      field('type', $._var_type),
      $.identifier,
      optional(seq('[', $.integer_literal, ']')),
      repeat(seq(',', $.identifier, optional(seq('[', $.integer_literal, ']')))),
      ';',
    ),

    config_group: $ => seq('(', optional($.identifier), ')'),

    _var_modifier: $ => choice(
      kw('config'), kw('const'), kw('editconst'), kw('export'),
      kw('globalconfig'), kw('input'), kw('localized'), kw('native'),
      kw('private'), kw('protected'), kw('transient'), kw('travel'),
      kw('editinline'), kw('deprecated'), kw('edfindable'),
      kw('editinlineuse'), kw('editinlinenotify'),
    ),

    _var_type: $ => choice(
      $.dynamic_array_type,
      $.class_type,
      $.type_identifier,
    ),

    dynamic_array_type: $ => seq(
      kw('array'), '<', repeat($._var_modifier), $._var_type, '>',
    ),

    class_type: $ => seq(
      kw('class'), optional(seq('<', $.package_identifier, '>')),
    ),

    type_identifier: $ => $.package_identifier,

    // Const declarations
    const_declaration: $ => seq(
      kw('const'), $.identifier, '=', $._const_value, ';',
    ),

    _const_value: $ => choice(
      $.integer_literal,
      $.float_literal,
      $.string_literal,
      $.name_literal,
      $.boolean_literal,
      $.none_literal,
      $.identifier,
    ),

    // Enum declarations
    enum_declaration: $ => seq(
      kw('enum'), field('name', $.identifier),
      '{', $.identifier, repeat(seq(',', $.identifier)), optional(','), '}',
      optional(';'),
    ),

    // Struct declarations
    struct_declaration: $ => seq(
      kw('struct'),
      repeat(choice(kw('native'), kw('export'), kw('transient'))),
      field('name', $.identifier),
      optional(seq(kw('extends'), $.package_identifier)),
      '{', repeat($.var_declaration), '}',
      optional(';'),
    ),
    function_declaration: $ => seq(
      repeat($._function_modifier),
      $._function_type,
      optional(field('return_type', $._var_type)),
      field('name', $.identifier),
      '(',
      optional(seq($.parameter, repeat(seq(',', $.parameter)))),
      ')',
      choice(
        $.block,
        ';',
        seq($.block, optional(';')),
      ),
    ),

    _function_type: $ => choice(
      kw('function'),
      kw('event'),
      kw('delegate'),
    ),

    _function_modifier: $ => choice(
      kw('static'), kw('final'), kw('iterator'), kw('latent'),
      kw('simulated'), kw('singular'), kw('exec'),
      kw('private'), kw('protected'),
      seq(kw('native'), optional(seq('(', $.integer_literal, ')'))),
    ),

    parameter: $ => seq(
      repeat(choice(kw('optional'), kw('out'), kw('coerce'), kw('skip'))),
      field('type', $._var_type),
      $.identifier,
    ),

    block: $ => seq('{', repeat($._statement), '}'),

    local_declaration: $ => seq(
      kw('local'), $._var_type, $.identifier,
      repeat(seq(',', $.identifier)),
      ';',
    ),

    _statement: $ => choice(
      $.local_declaration,
      $.return_statement,
      $.expression_statement,
      ';',
    ),

    return_statement: $ => seq(kw('return'), optional($._expression), ';'),

    expression_statement: $ => seq($._expression, ';'),

    _expression: $ => choice(
      $.identifier,
      $.integer_literal,
      $.float_literal,
      $.string_literal,
      $.name_literal,
      $.boolean_literal,
      $.none_literal,
    ),
    state_declaration: $ => 'PLACEHOLDER_STATE',
    replication_block: $ => 'PLACEHOLDER_REPL',
    defaultproperties_block: $ => 'PLACEHOLDER_DEFPROPS',
    preprocessor_directive: $ => 'PLACEHOLDER_PREPROC',

    package_identifier: $ => seq(
      $.identifier,
      optional(seq('.', $.identifier)),
    ),

    identifier: $ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    // Comments
    comment: $ => token(seq(
      '/*',
      /[^*]*\*+([^/*][^*]*\*+)*/,
      '/',
    )),

    line_comment: $ => token(seq('//', /.*/)),

    // Literals
    integer_literal: $ => token(choice(
      /[0-9]+/,
      /0[xX][0-9a-fA-F]+/,
    )),

    float_literal: $ => token(choice(
      /[0-9]+\.[0-9]*/,
      /[0-9]*\.[0-9]+/,
      /[0-9]+[eE][+-]?[0-9]+/,
      /[0-9]+\.[0-9]*[eE][+-]?[0-9]+/,
    )),

    string_literal: $ => seq(
      '"',
      repeat(choice(
        /[^"\\]+/,
        /\\./,
      )),
      '"',
    ),

    name_literal: $ => seq(
      "'",
      repeat(/[^']/),
      "'",
    ),

    boolean_literal: $ => token(prec(1, choice(ci('true'), ci('false')))),

    none_literal: $ => token(prec(1, ci('none'))),
  },
});
