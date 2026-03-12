import React from 'react'

export interface ValidationResult {
  success: boolean;
  error?: string;
  processedCode?: string;
}

export function validateComponentCode(code: string): ValidationResult {
  try {
    let processedCode = code.trim();
    const Babel = (window as any).Babel;

    let explicitReturn: string | null = null;
    const returnMatch = processedCode.match(/(?:\n|^)return\s+([a-zA-Z0-9_$]+);?\s*$/);
    const startReturnMatch = processedCode.match(/^return\s+/);

    if (returnMatch) {
      explicitReturn = returnMatch[1];
      processedCode = processedCode.replace(/(?:\n|^)return\s+([a-zA-Z0-9_$]+);?\s*$/, '').trim();
    } else if (startReturnMatch) {
      processedCode = processedCode.replace(/^return\s+/, '').trim();
      explicitReturn = 'anonymous_result'; 
    }

    if (Babel) {
      try {
        const codeToTranspile = explicitReturn === 'anonymous_result' 
          ? `(function(){ return (${processedCode}) })`
          : processedCode;

        const result = Babel.transform(codeToTranspile, {
          presets: ['react'],
          filename: 'component.tsx'
        });
        processedCode = result.code;
        
        processedCode = processedCode
          .replace(/"use strict";/g, '')
          .replace(/import\s+.*?\s+from\s+['"].*?['"];?/g, '')
          .trim();
          
        if (explicitReturn === 'anonymous_result') {
          processedCode = processedCode.replace(/^\s*\(?function\s*\(\)\s*\{\s*return\s*/, '');
          processedCode = processedCode.replace(/\s*\}?\s*\)\s*;?\s*$/, '');
        }
      } catch (babelErr) {
        return { 
          success: false, 
          error: `Transpilation failed: ${babelErr instanceof Error ? babelErr.message : String(babelErr)}` 
        };
      }
    }

    if (explicitReturn === 'anonymous_result') {
      processedCode = `return ${processedCode}`;
    } else if (explicitReturn) {
      processedCode += `\nreturn ${explicitReturn};`;
    } else {
      if (processedCode.includes('exports.default')) {
        processedCode += `\nreturn exports.default;`;
      } else {
        const funcMatch = processedCode.match(/(?:function|const|let|var)\s+([a-zA-Z0-9_$]+)\s*=/g);
        if (funcMatch) {
           const lastMatch = funcMatch[funcMatch.length - 1];
           const nameMatch = lastMatch.match(/(?:function|const|let|var)\s+([a-zA-Z0-9_$]+)/);
           if (nameMatch) {
             processedCode += `\nreturn ${nameMatch[1]};`;
           }
        } else if (processedCode.startsWith('React.createElement')) {
           processedCode = `return ${processedCode}`;
        }
      }
    }

    const factory = new Function('React', 'useState', 'useEffect', 'useMemo', 'useCallback', 'useRef', processedCode);
    const result = factory(
      React, 
      () => [null, () => {}],
      () => {},
      (fn: any) => fn(),
      (fn: any) => fn,
      () => ({ current: null })
    );
    
    if (typeof result !== 'function' && !React.isValidElement(result)) {
      return { success: false, error: 'Code did not return a valid React component or element' };
    }
    
    return { success: true, processedCode };
  } catch (err) {
    return { 
      success: false, 
      error: err instanceof Error ? err.message : String(err) 
    };
  }
}
