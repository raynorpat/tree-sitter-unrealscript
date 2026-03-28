; Keywords
[
  "class" "extends" "expands" "var" "local" "function" "event"
  "delegate" "state" "enum" "struct" "replication"
  "defaultproperties" "ignores" "new"
] @keyword

; Control flow
[
  "if" "else" "for" "while" "do" "until" "switch" "case" "default"
  "return" "break" "continue" "foreach" "goto" "stop" "assert"
] @keyword.control

; Modifiers
[
  "static" "final" "native" "simulated" "reliable" "unreliable"
  "config" "const" "editconst" "transient" "travel" "input"
  "abstract" "exec" "singular" "iterator" "latent" "within"
  "private" "protected" "optional" "out" "coerce" "skip"
  "auto" "noexport" "exportstructs" "placeable" "notplaceable"
  "editinlinenew" "noteditinlinenew" "safereplace" "perobjectconfig"
  "nativereplication" "collapsecategories" "dontcollapsecategories"
  "dependson" "hidecategories" "showcategories" "globalconfig"
  "localized" "deprecated" "edfindable" "editinline"
  "editinlineuse" "editinlinenotify" "export"
] @keyword.modifier

; Built-in types
((type_identifier (package_identifier (identifier) @type.builtin))
 (#match? @type.builtin "^[iI][nN][tT]$|^[fF][lL][oO][aA][tT]$|^[bB][oO][oO][lL]$|^[bB][yY][tT][eE]$|^[sS][tT][rR][iI][nN][gG]$|^[nN][aA][mM][eE]$"))

; Type names
(class_declaration name: (identifier) @type)
(enum_declaration name: (identifier) @type)
(struct_declaration name: (identifier) @type)
(type_identifier (package_identifier (identifier) @type))

; Function names
(function_declaration name: (identifier) @function)
(call_expression function: (identifier) @function.call)
(call_expression function: (member_expression "." (identifier) @function.call))

; Variables
(var_declaration (identifier) @variable)
(parameter (identifier) @variable.parameter)

; Built-in variables
[
  "self" "default" "super"
] @variable.builtin

; Literals
(boolean_literal) @constant.builtin
(none_literal) @constant.builtin
(integer_literal) @number
(float_literal) @number
(string_literal) @string
(name_literal) @string.special

; Comments
(comment) @comment
(line_comment) @comment

; Operators
[
  "=" "+=" "-=" "*=" "/=" "&=" "|=" "^="
  "+" "-" "*" "/" "%" "**"
  "==" "!=" "~=" "<" ">" "<=" ">="
  "&&" "||" "^^"
  "&" "|" "^" "~"
  "<<" ">>" ">>>"
  "$" "@"
  "!" "++" "--"
  "."
] @operator

; Punctuation
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
[";" "," ":"] @punctuation.delimiter

; Preprocessor
(preprocessor_directive) @preproc
