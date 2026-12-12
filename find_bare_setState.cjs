const ts = require('typescript');
const fs = require('fs');
const glob = require('glob');

const files = glob.sync('components/*.tsx');

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);

  const visit = (node, inComponentOrHook, inCallbackOrEffect, inJSX) => {
    if (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node)) {
      // If we are passing an arrow function to useEffect/useCallback/onClick etc., it's a callback.
      const isCallback = node.parent && (ts.isCallExpression(node.parent) || ts.isJsxExpression(node.parent));
      ts.forEachChild(node, child => visit(child, true, inCallbackOrEffect || isCallback, inJSX));
      return;
    }

    if (ts.isCallExpression(node)) {
      const expr = node.expression.getText(sourceFile);
      if (['useEffect', 'useCallback', 'useMemo', 'setTimeout', 'setInterval'].includes(expr)) {
        ts.forEachChild(node, child => visit(child, inComponentOrHook, true, inJSX));
        return;
      }
      
      if (/^set[A-Z]/.test(expr)) {
        if (inComponentOrHook && !inCallbackOrEffect) {
          console.log(`Bare setState found in ${file}: ${expr}`);
        }
      }
    }

    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
       ts.forEachChild(node, child => visit(child, inComponentOrHook, inCallbackOrEffect, true));
       return;
    }

    // if it's an attribute like onClick={() => {}}, the arrow function logic above catches it.
    
    ts.forEachChild(node, child => visit(child, inComponentOrHook, inCallbackOrEffect, inJSX));
  };

  visit(sourceFile, false, false, false);
});
