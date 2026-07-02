let typingTimer;
let activeElement = null;
const DONE_TYPING_INTERVAL = 1000; // 1 second

// Create UI Elements
const iconContainer = document.createElement('div');
iconContainer.id = 'ai-grammar-icon';
iconContainer.innerHTML = `✨`; // Simple sparkle icon for now
document.body.appendChild(iconContainer);

const popupDialog = document.createElement('div');
popupDialog.id = 'ai-grammar-popup';
document.body.appendChild(popupDialog);

// Hide UI initially
iconContainer.style.display = 'none';
popupDialog.style.display = 'none';

// Event Listeners for input
document.addEventListener('input', (e) => {
  const target = e.target;
  // Check if it's a text input, textarea, or contenteditable
  if (target.tagName === 'TEXTAREA' || 
      (target.tagName === 'INPUT' && target.type === 'text') || 
      target.isContentEditable) {
      
      activeElement = target;
      
      iconContainer.style.display = 'none';
      popupDialog.style.display = 'none';
      
      clearTimeout(typingTimer);
      typingTimer = setTimeout(doneTyping, DONE_TYPING_INTERVAL);
  }
});

function doneTyping() {
  if (!activeElement) return;

  const text = getElementText(activeElement);
  if (!text || text.trim().length === 0) return;

  // Position the icon near the active element
  const rect = activeElement.getBoundingClientRect();
  
  let iconTop = window.scrollY + rect.bottom - 30;
  let iconLeft = window.scrollX + rect.right - 30;
  
  // Ensure icon stays within bounds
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

function adjustPopupPosition(el, popup) {
    const elRect = el.getBoundingClientRect();
    const popupRect = popup.getBoundingClientRect();
    
    let topPos = window.scrollY + elRect.bottom + 5;
    let leftPos = window.scrollX + elRect.left;
    
    // Check bottom boundary
    if (elRect.bottom + popupRect.height > window.innerHeight) {
        // Place above the element
        topPos = window.scrollY + elRect.top - popupRect.height - 5;
        // If it goes above the screen, stick to the bottom of the screen
        if (topPos < window.scrollY) {
            topPos = window.scrollY + window.innerHeight - popupRect.height - 10;
        }
    }
    
    // Check right boundary
    if (elRect.left + popupRect.width > window.innerWidth) {
        leftPos = window.scrollX + window.innerWidth - popupRect.width - 20;
    }
    
    // Check left boundary
    if (leftPos < window.scrollX) {
        leftPos = window.scrollX + 10;
    }
    
    popup.style.top = `${topPos}px`;
    popup.style.left = `${leftPos}px`;
}

iconContainer.addEventListener('click', async () => {
  if (!activeElement) return;
  
  // Select text
  selectAllText(activeElement);
  
  const originalText = getElementText(activeElement);
  
  // Show loading state in popup
  const rect = activeElement.getBoundingClientRect();
  popupDialog.style.top = `${window.scrollY + rect.bottom + 5}px`;
  popupDialog.style.left = `${window.scrollX + rect.left}px`;
  popupDialog.innerHTML = `<div class="ai-loader">Fixing grammar...</div>`;
  popupDialog.style.display = 'block';
  iconContainer.style.display = 'none';

  adjustPopupPosition(activeElement, popupDialog);

  // Send to background to fix
  chrome.runtime.sendMessage({ action: "fixGrammar", text: originalText }, (response) => {
    if (chrome.runtime.lastError) {
       popupDialog.innerHTML = `<div class="ai-error">Error: ${chrome.runtime.lastError.message}</div>`;
       adjustPopupPosition(activeElement, popupDialog);
       return;
    }

    if (response && response.success) {
      const fixedText = response.correctedText;
      
      if (fixedText === originalText) {
        popupDialog.innerHTML = `<div class="ai-success">Looks good! No issues found.</div>`;
        adjustPopupPosition(activeElement, popupDialog);
        setTimeout(() => popupDialog.style.display = 'none', 2000);
        return;
      }

      // Show options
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

      adjustPopupPosition(activeElement, popupDialog);

      document.getElementById('ai-btn-apply').addEventListener('click', () => {
        setElementText(activeElement, fixedText);
        popupDialog.style.display = 'none';
      });

      document.getElementById('ai-btn-dismiss').addEventListener('click', () => {
        popupDialog.style.display = 'none';
      });

    } else {
      popupDialog.innerHTML = `<div class="ai-error">Error: ${response.error}</div>`;
      adjustPopupPosition(activeElement, popupDialog);
    }
  });
});

// Hide UI when clicking outside
document.addEventListener('click', (e) => {
  if (e.target !== iconContainer && !iconContainer.contains(e.target) &&
      e.target !== popupDialog && !popupDialog.contains(e.target) &&
      e.target !== activeElement) {
    iconContainer.style.display = 'none';
    popupDialog.style.display = 'none';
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
