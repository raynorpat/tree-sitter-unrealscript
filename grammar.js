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

  conflicts: $ => [
    [$._expression, $.type_identifier],
    [$.argument_list, $.parenthesized_expression],
    [$._function_modifier, $.state_declaration],
  ],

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
    function_declaration: $ => prec.right(seq(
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
    )),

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
      $.if_statement,
      $.while_statement,
      $.for_statement,
      $.do_until_statement,
      $.foreach_statement,
      $.switch_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.goto_statement,
      $.stop_statement,
      $.assert_statement,
      $.label,
      $.expression_statement,
      ';',
    ),

    if_statement: $ => prec.right(seq(
      kw('if'),
      field('condition', $.parenthesized_expression),
      field('body', $._statement_or_block),
      optional(seq(kw('else'), field('alternative', $._statement_or_block))),
    )),

    _statement_or_block: $ => choice($.block, $._statement),

    while_statement: $ => seq(
      kw('while'),
      field('condition', $.parenthesized_expression),
      field('body', $._statement_or_block),
    ),

    for_statement: $ => seq(
      kw('for'), '(',
      field('init', $._expression), ';',
      field('condition', $._expression), ';',
      field('update', $._expression), ')',
      field('body', $._statement_or_block),
    ),

    do_until_statement: $ => prec.right(seq(
      kw('do'), $._statement_or_block,
      kw('until'), $.parenthesized_expression,
      optional(';'),
    )),

    foreach_statement: $ => seq(
      kw('foreach'), $._expression, $._statement_or_block,
    ),

    switch_statement: $ => seq(
      kw('switch'), $.parenthesized_expression,
      '{', repeat(choice($.case_clause, $.default_clause)), '}',
    ),

    case_clause: $ => prec.left(seq(kw('case'), $._expression, ':', repeat($._statement))),
    default_clause: $ => prec.left(seq(kw('default'), ':', repeat($._statement))),

    break_statement: $ => seq(kw('break'), ';'),
    continue_statement: $ => seq(kw('continue'), ';'),
    goto_statement: $ => seq(kw('goto'), choice($.identifier, $.name_literal), ';'),
    stop_statement: $ => seq(kw('stop'), ';'),
    assert_statement: $ => seq(kw('assert'), $.parenthesized_expression, ';'),
    label: $ => seq($.identifier, ':'),

    return_statement: $ => seq(kw('return'), optional($._expression), ';'),

    expression_statement: $ => seq($._expression, ';'),

    _expression: $ => choice(
      $.assignment_expression,
      $.binary_expression,
      $.unary_expression,
      $.update_expression,
      $.call_expression,
      $.member_expression,
      $.index_expression,
      $.new_expression,
      $.parenthesized_expression,
      $.identifier,
      $.integer_literal,
      $.float_literal,
      $.string_literal,
      $.name_literal,
      $.boolean_literal,
      $.none_literal,
      $.class_reference,
      kw('self'),
      kw('default'),
      kw('super'),
    ),

    assignment_expression: $ => prec.right(1, seq(
      $._expression,
      choice('=', '+=', '-=', '*=', '/=', '&=', '|=', '^='),
      $._expression,
    )),

    binary_expression: $ => choice(
      ...[
        ['||', 2],
        ['&&', 3],
        ['|', 4],
        ['^', 5],
        ['&', 6],
        ['==', 7], ['!=', 7], ['~=', 7],
        ['<', 8], ['>', 8], ['<=', 8], ['>=', 8],
        ['<<', 9], ['>>', 9], ['>>>', 9],
        ['$', 10], ['@', 10],
        ['+', 11], ['-', 11],
        ['*', 12], ['/', 12], ['%', 12],
        ['**', 13], ['^^', 13],
      ].map(([op, prec_val]) =>
        prec.left(prec_val, seq($._expression, op, $._expression))
      ),
    ),

    unary_expression: $ => prec.right(14, seq(
      choice('-', '!', '~'),
      $._expression,
    )),

    update_expression: $ => choice(
      prec.right(15, seq(choice('++', '--'), $._expression)),
      prec.left(15, seq($._expression, choice('++', '--'))),
    ),

    call_expression: $ => prec.left(16, seq(
      field('function', $._expression),
      $.argument_list,
    )),

    argument_list: $ => seq(
      '(',
      optional(seq(
        optional($._expression),
        repeat(seq(',', optional($._expression))),
      )),
      ')',
    ),

    member_expression: $ => prec.left(16, seq(
      $._expression,
      '.',
      $.identifier,
    )),

    index_expression: $ => prec.left(16, seq(
      $._expression,
      '[',
      $._expression,
      ']',
    )),

    new_expression: $ => prec.right(14, seq(
      kw('new'),
      optional(seq('(', optional(seq($._expression, repeat(seq(',', $._expression)))), ')')),
      choice($.class_reference, $.identifier),
    )),

    class_reference: $ => seq(
      kw('class'),
      "'",
      $.package_identifier,
      "'",
    ),

    parenthesized_expression: $ => seq(
      '(',
      $._expression,
      ')',
    ),
    state_declaration: $ => seq(
      repeat(choice(kw('auto'), kw('simulated'))),
      kw('state'),
      optional(seq('(', ')')),
      field('name', $.identifier),
      optional(seq(kw('extends'), $.identifier)),
      $.state_body,
    ),

    state_body: $ => seq(
      '{',
      optional($.ignores_list),
      repeat($.function_declaration),
      repeat($._statement),
      '}',
    ),

    ignores_list: $ => seq(
      kw('ignores'), $.identifier, repeat(seq(',', $.identifier)), ';',
    ),

    replication_block: $ => seq(
      kw('replication'), '{', repeat($.replication_statement), '}',
    ),

    replication_statement: $ => seq(
      choice(kw('reliable'), kw('unreliable')),
      kw('if'), '(', $._expression, ')',
      $.identifier, repeat(seq(',', $.identifier)), ';',
    ),

    defaultproperties_block: $ => seq(
      kw('defaultproperties'), '{', repeat($.default_property), '}',
    ),

    default_property: $ => seq(
      $.identifier,
      optional(choice(seq('(', $.integer_literal, ')'), seq('[', $.integer_literal, ']'))),
      '=',
      $._default_value,
    ),

    _default_value: $ => choice(
      $._const_value,
      $.default_object_block,
    ),

    default_object_block: $ => seq(
      kw('begin'), kw('object'),
      repeat($.default_property),
      kw('end'), kw('object'),
    ),

    preprocessor_directive: $ => token(seq('#', ci('exec'), /.*/)),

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
