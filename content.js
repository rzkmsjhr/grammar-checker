let typingTimer;
let activeElement = null;
const DONE_TYPING_INTERVAL = 1000;

// Selection Mode State
let isSelectionMode = false;
let selectedText = '';
let currentRange = null;

// Create UI Elements
const iconContainer = document.createElement('div');
iconContainer.id = 'ai-grammar-icon';
iconContainer.innerHTML = `✨`;
document.body.appendChild(iconContainer);

const popupDialog = document.createElement('div');
popupDialog.id = 'ai-grammar-popup';
document.body.appendChild(popupDialog);

// Hide UI initially
iconContainer.style.display = 'none';
popupDialog.style.display = 'none';

// Event Listeners for typing
document.addEventListener('input', (e) => {
  const target = e.target;
  if (target.tagName === 'TEXTAREA' || 
      (target.tagName === 'INPUT' && target.type === 'text') || 
      target.isContentEditable) {
      
      activeElement = target;
      isSelectionMode = false;
      
      iconContainer.style.display = 'none';
      popupDialog.style.display = 'none';
      
      clearTimeout(typingTimer);
      typingTimer = setTimeout(doneTyping, DONE_TYPING_INTERVAL);
  }
});

function doneTyping() {
  if (!activeElement || isSelectionMode) return;

  const text = getElementText(activeElement);
  if (!text || text.trim().length === 0) return;

  const rect = activeElement.getBoundingClientRect();
  positionIcon(rect);
}

// Event Listener for text selection
document.addEventListener('mouseup', (e) => {
  // Ignore clicks on our UI
  if (iconContainer.contains(e.target) || popupDialog.contains(e.target)) return;

  const selection = window.getSelection();
  const text = selection.toString().trim();
  
  if (text.length > 0) {
    isSelectionMode = true;
    selectedText = text;
    currentRange = selection.getRangeAt(0).cloneRange();
    
    // Position near the selection
    const rect = currentRange.getBoundingClientRect();
    positionIcon(rect);
  } else {
    if (isSelectionMode) {
      isSelectionMode = false;
      currentRange = null;
      selectedText = '';
    }
  }
});

function positionIcon(rect) {
  let iconTop = window.scrollY + rect.bottom - 10;
  let iconLeft = window.scrollX + rect.right - 10;
  
  if (rect.right > window.innerWidth) {
      iconLeft = window.scrollX + window.innerWidth - 40;
  }
  
  iconContainer.style.top = `${iconTop}px`;
  iconContainer.style.left = `${iconLeft}px`;
  iconContainer.style.display = 'flex';
}

function getElementText(el) {
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    return el.value;
  } else if (el.isContentEditable) {
    return el.innerText;
  }
  return '';
}

function setElementText(el, text) {
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    el.value = text;
  } else if (el.isContentEditable) {
    el.innerText = text;
  }
}

function selectAllText(el) {
  el.focus();
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    el.select();
  } else if (el.isContentEditable) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

function adjustPopupPosition(rect, popup) {
    if (rect instanceof Element) {
        rect = rect.getBoundingClientRect();
    }
    const popupRect = popup.getBoundingClientRect();
    
    let topPos = window.scrollY + rect.bottom + 5;
    let leftPos = window.scrollX + rect.left;
    
    if (rect.bottom + popupRect.height > window.innerHeight) {
        topPos = window.scrollY + rect.top - popupRect.height - 5;
        if (topPos < window.scrollY) {
            topPos = window.scrollY + window.innerHeight - popupRect.height - 10;
        }
    }
    
    if (rect.left + popupRect.width > window.innerWidth) {
        leftPos = window.scrollX + window.innerWidth - popupRect.width - 20;
    }
    
    if (leftPos < window.scrollX) {
        leftPos = window.scrollX + 10;
    }
    
    popup.style.top = `${topPos}px`;
    popup.style.left = `${leftPos}px`;
}

iconContainer.addEventListener('click', async (e) => {
  e.stopPropagation();
  e.preventDefault();

  let textToFix = '';
  let targetRect = null;

  if (isSelectionMode && selectedText.length > 0 && currentRange) {
    textToFix = selectedText;
    targetRect = currentRange.getBoundingClientRect();
  } else if (activeElement) {
    selectAllText(activeElement);
    textToFix = getElementText(activeElement);
    targetRect = activeElement.getBoundingClientRect();
  } else {
    return;
  }
  
  if (!textToFix) return;

  const originalText = textToFix;
  
  popupDialog.innerHTML = `<div class="ai-loader">Fixing grammar...</div>`;
  popupDialog.style.display = 'block';
  iconContainer.style.display = 'none';

  adjustPopupPosition(targetRect, popupDialog);

  chrome.runtime.sendMessage({ action: "fixGrammar", text: originalText }, (response) => {
    if (chrome.runtime.lastError) {
       popupDialog.innerHTML = `<div class="ai-error">Error: ${chrome.runtime.lastError.message}</div>`;
       adjustPopupPosition(targetRect, popupDialog);
       return;
    }

    if (response && response.success) {
      const fixedText = response.correctedText;
      
      if (fixedText === originalText) {
        popupDialog.innerHTML = `<div class="ai-success">Looks good! No issues found.</div>`;
        adjustPopupPosition(targetRect, popupDialog);
        setTimeout(() => popupDialog.style.display = 'none', 2000);
        return;
      }

      popupDialog.innerHTML = `
        <div class="ai-popup-header">Grammar Suggestions</div>
        <div class="ai-diff">
           <del>${escapeHTML(originalText)}</del><br/>
           <ins>${escapeHTML(fixedText)}</ins>
        </div>
        <div class="ai-actions">
           <button id="ai-btn-apply" class="ai-btn ai-btn-primary">Apply Directly</button>
           <button id="ai-btn-dismiss" class="ai-btn">Dismiss</button>
        </div>
      `;

      adjustPopupPosition(targetRect, popupDialog);

      document.getElementById('ai-btn-apply').addEventListener('click', () => {
        if (isSelectionMode && currentRange) {
          const activeEl = document.activeElement;
          if (activeEl && (activeEl.tagName === 'TEXTAREA' || (activeEl.tagName === 'INPUT' && activeEl.type === 'text'))) {
            const start = activeEl.selectionStart;
            const end = activeEl.selectionEnd;
            if (start !== end) {
              activeEl.value = activeEl.value.substring(0, start) + fixedText + activeEl.value.substring(end);
              activeEl.selectionStart = activeEl.selectionEnd = start + fixedText.length;
            }
          } else {
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(currentRange);
            if (!document.execCommand('insertText', false, fixedText)) {
               currentRange.deleteContents();
               currentRange.insertNode(document.createTextNode(fixedText));
            }
          }
        } else if (activeElement) {
          setElementText(activeElement, fixedText);
        }
        popupDialog.style.display = 'none';
        
        isSelectionMode = false;
        currentRange = null;
        selectedText = '';
        window.getSelection().removeAllRanges();
      });

      document.getElementById('ai-btn-dismiss').addEventListener('click', () => {
        popupDialog.style.display = 'none';
      });

    } else {
      popupDialog.innerHTML = `<div class="ai-error">Error: ${response.error}</div>`;
      adjustPopupPosition(targetRect, popupDialog);
    }
  });
});

// Hide UI when clicking outside
document.addEventListener('click', (e) => {
  if (e.target !== iconContainer && !iconContainer.contains(e.target) &&
      e.target !== popupDialog && !popupDialog.contains(e.target)) {
    if (!window.getSelection().toString().trim()) {
      iconContainer.style.display = 'none';
      popupDialog.style.display = 'none';
    }
  }
});

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
