/**
 * A switch over a word the stack sends has a default.
 *
 * The stack adds words to a closed set under the same api_version, so a word
 * this console was built without can arrive in any field the generated
 * contract types as a union. A switch with a case for every word it knows and
 * no default returns nothing for that one, and the page shows a blank. With a
 * default, the page says it has no word for it.
 *
 * A switch is over a word the stack sends when its subject's type is written,
 * directly or through local aliases, with a type `@lemonfiber/sdk-ts` declares,
 * or when its subject is a property the contract declares.
 */
import ts from "typescript";

const FROM_THE_CONTRACT = /[\\/]@lemonfiber[\\/]sdk-ts[\\/]/;

/** How many local aliases deep a type is followed to reach the contract. */
const DEPTH = 6;

const declaredInTheContract = (symbol) =>
  (symbol?.declarations ?? []).some((declaration) =>
    FROM_THE_CONTRACT.test(declaration.getSourceFile().fileName),
  );

/** The symbol an import or alias names, followed to where it is declared. */
function resolved(checker, symbol) {
  return symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(symbol)
    : symbol;
}

/** The name a type reference or a `typeof` query writes, or nothing for any other node. */
function writtenName(node) {
  if (ts.isTypeReferenceNode(node)) {
    return node.typeName;
  }
  return ts.isTypeQueryNode(node) ? node.exprName : undefined;
}

/** Whether a type alias, a variable or a parameter is written with a type that names the contract. */
function declaredWithTheContract(checker, declaration, depth) {
  const written =
    ts.isTypeAliasDeclaration(declaration) ||
    ts.isVariableDeclaration(declaration) ||
    ts.isParameter(declaration);
  return written && namesTheContract(checker, declaration.type, depth - 1);
}

/** Whether a written name is a type the contract declares, or a local one written with one. */
function nameIsTheContract(checker, name, depth) {
  const symbol = resolved(checker, checker.getSymbolAtLocation(name));
  return (
    declaredInTheContract(symbol) ||
    (symbol?.declarations ?? []).some((declaration) =>
      declaredWithTheContract(checker, declaration, depth),
    )
  );
}

/** Whether a written type names, at any depth of local aliases, a type the contract declares. */
function namesTheContract(checker, typeNode, depth) {
  if (typeNode === undefined || depth === 0) {
    return false;
  }
  let found = false;
  const visit = (node) => {
    if (found || ts.isTypeLiteralNode(node)) {
      return;
    }
    if (ts.isIndexedAccessTypeNode(node)) {
      found = isAPropertyOfTheContract(checker, node, depth);
      return;
    }
    const name = writtenName(node);
    if (name !== undefined && nameIsTheContract(checker, name, depth)) {
      found = true;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(typeNode);
  return found;
}

/** Whether `T["k"]` names a property the contract declares, or one typed with a word of it. */
function isAPropertyOfTheContract(checker, node, depth) {
  if (
    !ts.isLiteralTypeNode(node.indexType) ||
    !ts.isStringLiteral(node.indexType.literal)
  ) {
    return namesTheContract(checker, node.objectType, depth - 1);
  }
  const property = checker
    .getTypeFromTypeNode(node.objectType)
    .getProperty(node.indexType.literal.text);
  return (
    declaredInTheContract(property) ||
    (property?.declarations ?? []).some(
      (declaration) =>
        "type" in declaration &&
        namesTheContract(checker, declaration.type, depth - 1),
    )
  );
}

/**
 * Whether a name is bound by `for (const x of LIST)` over a list this console
 * writes out itself, so every word it takes is one this console knows.
 */
function isTakenFromAListOfOurOwn(checker, symbol) {
  const declaration = symbol?.valueDeclaration;
  const loop = declaration?.parent?.parent;
  if (
    declaration === undefined ||
    !ts.isVariableDeclaration(declaration) ||
    loop === undefined ||
    !ts.isForOfStatement(loop) ||
    !ts.isIdentifier(loop.expression)
  ) {
    return false;
  }
  const list = resolved(
    checker,
    checker.getSymbolAtLocation(loop.expression),
  )?.valueDeclaration;
  const written =
    list !== undefined && ts.isVariableDeclaration(list)
      ? list.initializer
      : undefined;
  const literal =
    written !== undefined &&
    (ts.isAsExpression(written) || ts.isSatisfiesExpression(written))
      ? written.expression
      : written;
  return (
    literal !== undefined &&
    ts.isArrayLiteralExpression(literal) &&
    !FROM_THE_CONTRACT.test(list.getSourceFile().fileName)
  );
}

/** Whether an expression's value is a word the contract declares. */
function isAWordOfTheContract(checker, expression, depth) {
  if (depth === 0) {
    return false;
  }
  const node = ts.isParenthesizedExpression(expression)
    ? expression.expression
    : expression;
  if (
    ts.isIdentifier(node) &&
    isTakenFromAListOfOurOwn(
      checker,
      resolved(checker, checker.getSymbolAtLocation(node)),
    )
  ) {
    return false;
  }
  const type = checker.getTypeAtLocation(node);
  if (declaredInTheContract(type.aliasSymbol)) {
    return true;
  }
  if (
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node)
  ) {
    const symbol = checker.getSymbolAtLocation(
      ts.isPropertyAccessExpression(node) ? node.name : node.argumentExpression,
    );
    if (declaredInTheContract(symbol)) {
      return true;
    }
    return (symbol?.declarations ?? []).some(
      (declaration) =>
        "type" in declaration &&
        namesTheContract(checker, declaration.type, depth),
    );
  }
  if (ts.isIdentifier(node)) {
    const symbol = resolved(checker, checker.getSymbolAtLocation(node));
    return (symbol?.declarations ?? []).some(
      (declaration) =>
        ("type" in declaration &&
          namesTheContract(checker, declaration.type, depth)) ||
        (ts.isVariableDeclaration(declaration) &&
          declaration.type === undefined &&
          declaration.initializer !== undefined &&
          isAWordOfTheContract(checker, declaration.initializer, depth - 1)) ||
        (ts.isBindingElement(declaration) &&
          isAWordOfTheContract(checker, declaration.name, depth - 1) ===
            false &&
          declaredInTheContract(
            checker
              .getTypeAtLocation(declaration.parent)
              .getProperty(
                (declaration.propertyName ?? declaration.name).getText(),
              ),
          )),
    );
  }
  if (ts.isCallExpression(node)) {
    const signature = checker.getResolvedSignature(node);
    const declaration = signature?.getDeclaration();
    return (
      declaration !== undefined &&
      namesTheContract(checker, declaration.type, depth)
    );
  }
  return false;
}

/** Whether a type can be `undefined`. */
const mayBeUndefined = (type) =>
  type.isUnion()
    ? type.types.some(mayBeUndefined)
    : (type.flags &
        (ts.TypeFlags.Undefined | ts.TypeFlags.Any | ts.TypeFlags.Unknown)) !==
      0;

/** Whether a type is one word, or a choice of words, of a closed set. */
const isClosed = (type) =>
  type.isUnion() ? type.types.every(isClosed) : type.isStringLiteral();

/**
 * The contract's types named in `spoken`, as the checker holds them: sets this
 * console names itself, or that the SDK reads only after checking the word is
 * one the contract lists.
 */
function spokenTypes(checker, program, spoken) {
  const found = [];
  for (const file of program.getSourceFiles()) {
    if (!FROM_THE_CONTRACT.test(file.fileName)) {
      continue;
    }
    const module = checker.getSymbolAtLocation(file);
    for (const exported of module === undefined
      ? []
      : checker.getExportsOfModule(module)) {
      if (spoken.includes(exported.getName())) {
        found.push(
          checker.getDeclaredTypeOfSymbol(resolved(checker, exported)),
        );
      }
    }
  }
  return found;
}

/** Whether every word a key can be is one of a set this console names itself. */
const isSpoken = (checker, key, spoken) =>
  spoken.some((type) => checker.isTypeAssignableTo(key, type));

/** The checker, where the file is read with types. */
function checkerOf(context) {
  const services = context.sourceCode.parserServices;
  return services?.program === undefined || services.program === null
    ? undefined
    : { services, checker: services.program.getTypeChecker() };
}

/**
 * A table looked up by a word the stack sends may not have it.
 *
 * A table typed `Record<Word, V>` claims an entry for every word, so a lookup
 * by one this console was built without reads `undefined` where the types say
 * it cannot, and the page shows a blank or throws. Typed `Partial<Record<Word, V>>`,
 * the lookup can miss, and the page says what it has no word for.
 */
export const lookupMayMiss = {
  meta: {
    type: "problem",
    docs: {
      description:
        "A lookup by a word the stack sends is typed so that it can miss.",
    },
    messages: {
      noMiss:
        "This looks a table up by a word the stack sends, and a newer stack can send one the table has no entry for. Type the table `Partial<Record<…>>` and say the word this page has no word for where the lookup misses.",
    },
    schema: [
      {
        type: "object",
        properties: {
          spoken: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const typed = checkerOf(context);
    if (typed === undefined) {
      return {};
    }
    const { services, checker } = typed;
    const spoken = spokenTypes(
      checker,
      services.program,
      context.options[0]?.spoken ?? [],
    );
    return {
      "MemberExpression[computed=true]"(node) {
        const element = services.esTreeNodeToTSNodeMap.get(node);
        if (!ts.isElementAccessExpression(element)) {
          return;
        }
        if (
          node.parent.type === "AssignmentExpression" &&
          node.parent.left === node
        ) {
          return;
        }
        const key = checker.getTypeAtLocation(element.argumentExpression);
        if (
          !isClosed(key) ||
          isSpoken(checker, key, spoken) ||
          mayBeUndefined(checker.getTypeAtLocation(element)) ||
          !isAWordOfTheContract(checker, element.argumentExpression, DEPTH)
        ) {
          return;
        }
        context.report({ node, messageId: "noMiss" });
      },
    };
  },
};

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "A switch over a word the stack sends has a default that says the page has no word for it.",
    },
    messages: {
      noDefault:
        "This switches over a word the stack sends, and a newer stack can send one this page has no case for. Add `default:` that shows it as a word this page has no word for, never a blank.",
    },
    schema: [],
  },
  create(context) {
    const typed = checkerOf(context);
    if (typed === undefined) {
      return {};
    }
    const { services, checker } = typed;
    return {
      SwitchStatement(node) {
        if (node.cases.some((option) => option.test === null)) {
          return;
        }
        const expression = services.esTreeNodeToTSNodeMap.get(
          node.discriminant,
        );
        if (isAWordOfTheContract(checker, expression, DEPTH)) {
          context.report({ node: node.discriminant, messageId: "noDefault" });
        }
      },
    };
  },
};

/** Whether a node is one of the console's own messages, said. */
const isSaid = (node) =>
  node.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.type === "Identifier" &&
  node.callee.object.name === "m";

/** The word an equality asks about, where it is held against another word. */
function askedAbout(test) {
  if (
    test.type !== "BinaryExpression" ||
    (test.operator !== "===" && test.operator !== "!==")
  ) {
    return undefined;
  }
  const isWord = (node) =>
    node.type === "Literal" &&
    typeof node.value === "string" &&
    node.value !== "";
  if (isWord(test.right)) {
    return test.left;
  }
  return isWord(test.left) ? test.right : undefined;
}

/**
 * A choice between two sentences by one word the stack sends says the second of
 * every word it does not ask about.
 *
 * `word === "a" ? m.a() : m.b()` reads as naming both words of a set of two, and
 * says `b` of one a newer stack adds. A switch with a default says of that one
 * that the page has no word for it.
 */
export const choiceSaysBoth = {
  meta: {
    type: "problem",
    docs: {
      description:
        "A sentence is not chosen by asking about one word the stack sends.",
    },
    messages: {
      twoWay:
        "This says its second sentence of every word but one, and a newer stack can send a word that is neither. Use a switch with a default that says this page has no word for it.",
    },
    schema: [],
  },
  create(context) {
    const typed = checkerOf(context);
    if (typed === undefined) {
      return {};
    }
    const { services, checker } = typed;
    return {
      ConditionalExpression(node) {
        const asked = askedAbout(node.test);
        if (
          asked === undefined ||
          !isSaid(node.consequent) ||
          !isSaid(node.alternate)
        ) {
          return;
        }
        const word = services.esTreeNodeToTSNodeMap.get(asked);
        if (isAWordOfTheContract(checker, word, DEPTH)) {
          context.report({ node, messageId: "twoWay" });
        }
      },
    };
  },
};
