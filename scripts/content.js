/**
 * content.js
 * * This script is injected into and runs on the target webpage (the OTE form).
 * It listens for messages from the popup script (`popup.js`) and manipulates
 * the webpage's DOM to fill out or clear the form.
 */

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
  if (request.action === 'fill') {
    // Now passing both the rating value and the selected section.
    fillForm(request.value, request.section);
    sendResponse({ status: `Form filled for section ${request.section} with value: ${request.value}` });
  } else if (request.action === 'clear') {
    clearForm();
    sendResponse({ status: 'Form cleared' });
  }
  return true;
});

/**
 * Clicks table cells corresponding to the rating value within a specific section.
 * @param {number} ratingValue - The value of the rating to select (1-7).
 * @param {string} sectionKey - The identifier for the section (e.g., 'all', 'section-1').
 */
function fillForm(ratingValue, sectionKey) {
  const clickSelector = `td.td-rating[data-th="${ratingValue} pts"]`;

  // If the user wants to fill all sections, use the simple, original logic.
  if (sectionKey === 'all') {
    const allClickableCells = document.querySelectorAll(clickSelector);
    console.log(`OTE Helper: Found ${allClickableCells.length} cells to click in all sections.`);
    allClickableCells.forEach(cell => cell.click());
    return;
  }

  // --- LOGIC FOR SPECIFIC SECTIONS ---
  // This object maps the section keys from the popup to the text found in the form's headers.
  // You may need to adjust the text here if it doesn't exactly match the live website.
  const sectionHeadersText = {
    'section-1': '1. LEARNING PROCESS',
    'section-2': '2. INSTRUCTIONAL DELIVERIES',
    'section-3': '3. ASSESSMENT',
    'section-4': '4. LEARNING ENVIRONMENT',
    'section-5': '5. CLASSROOM MANAGEMENT',
    'section-6': '6. TEACHER QUALITIES'
  };

  const allRows = document.querySelectorAll('tr');
  let inTargetSection = false;
  let rowsToFill = [];

  const startText = sectionHeadersText[sectionKey];
  // Determine the start of the *next* section to know where to stop.
  const nextSectionNumber = parseInt(sectionKey.split('-')[1]) + 1;
  
  for (const row of allRows) {
    // Find the text content of the row, ignoring extra spaces.
    const rowText = row.innerText.trim();

    // Check if this row is the header of the *next* section.
    if (inTargetSection && rowText.startsWith(`${nextSectionNumber}.`)) {
      break; // Stop processing once we hit the next section.
    }

    // Check if this row is the header of the section we want to start filling.
    if (rowText.startsWith(startText)) {
      inTargetSection = true;
      continue; // Skip the header row itself, start filling on the next one.
    }

    // If we are inside our target section, add this row to the list.
    if (inTargetSection) {
      rowsToFill.push(row);
    }
  }

  // Now, iterate only through the rows we collected for the target section.
  console.log(`OTE Helper: Found ${rowsToFill.length} question rows in section "${startText}".`);
  rowsToFill.forEach(row => {
    const cellToClick = row.querySelector(clickSelector);
    if (cellToClick) {
      cellToClick.click();
    }
  });
}

/**
 * Clears all selected radio buttons on the form, including their visual styles.
 */
function clearForm() {
  // Find all the hidden radio buttons that are currently checked.
  const selectedRadioButtons = document.querySelectorAll('input[type="radio"]:checked');
  
  // Find all the table cells that are visually highlighted as selected.
  const selectedCells = document.querySelectorAll('td.bg-success');

  if (selectedRadioButtons.length > 0) {
    console.log(`OTE Helper: Clearing ${selectedRadioButtons.length} selected buttons.`);
    
    // 1. Uncheck the actual radio button inputs.
    selectedRadioButtons.forEach(button => {
      button.checked = false;
      // Dispatching a change event is good practice in case any scripts are listening.
      button.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // 2. Remove the visual styling from the table cells and checkmarks.
    selectedCells.forEach(cell => {
      // Remove the green background from the table cell.
      cell.classList.remove('bg-success');
      
      // Find the checkmark icon div inside the cell.
      const checkmark = cell.querySelector('.helper-checks');
      if (checkmark) {
        // Remove the 'sed' (selected) class to hide the checkmark icon.
        checkmark.classList.remove('sed'); 
      }
    });

  } else {
    console.log("OTE Helper: No buttons were selected, nothing to clear.");
  }
}
