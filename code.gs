const TIMEZONE = "Asia/Kolkata";

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const getSafeData = (name) => {
    const sheet = ss.getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) return [];
    return sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  };

  let targets = getSafeData("Target_Goals");
  // Sort by Period (Column B / Index 1) ascending
  targets.sort((a, b) => Number(a[1]) - Number(b[1]));

  const output = {
    targets: targets, // Now returns ALL targets sorted
    current: getSafeData("Current_State").slice(-1)[0] || [],
    rawExpenses: getSafeData("Expense_Logs"),
    rawHealth: getSafeData("Routine_Logs"),
    rawExercise: getSafeData("Exercise_Logs")
  };

  return ContentService.createTextOutput(JSON.stringify(output)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const data = JSON.parse(e.postData.contents);
  const now = new Date();

  try {
    if (data.action === 'TARGET_UPDATE') {
      // ss.getSheetByName("Target_Goals").appendRow([now.setHours(0,0,0,0), data.period, data.corpus, data.invest, data.emergency, data.savings, data.stocks, data.sip, data.liquid, data.weight, data.fat, data.muscle, data.ldl, data.hdl]);
      const sheet = ss.getSheetByName("Target_Goals");
      const values = sheet.getDataRange().getValues();
      const targetPeriod = Number(data.period); // The "1", "3", "5" etc.
      let foundRow = -1;

      // Search for existing period in Column B (Index 1)
      for (let i = 1; i < values.length; i++) {
        if (Number(values[i][1]) === targetPeriod) {
          foundRow = i + 1;
          break;
        }
      }

      const rowData = [now.setHours(0,0,0,0), targetPeriod, data.corpus, data.invest, data.emergency, data.savings, data.stocks, data.sip, data.liquid, data.weight, data.fat, data.muscle, data.ldl, data.hdl];

      if (foundRow !== -1) {
        sheet.getRange(foundRow, 1, 1, rowData.length).setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
    } 
    else if (data.action === 'CURRENT_STATE_UPDATE') {
      ss.getSheetByName("Current_State").appendRow([now.setHours(0,0,0,0), data.corpus, data.invest, data.emergency, data.savings, data.stocks, data.sip, data.liquid, data.weight, data.fat, data.muscle, data.ldl, data.hdl]);
    }
    else if (data.action === 'EXPENSE_LOG') {
      updateDailyRow(ss, "Expense_Logs", [now, data.credit, data.debit, data.paid, data.given, data.stocks, data.sip, data.ppf, data.epf, data.gold, data.realestate, data.crypto, data.emi]);
    }
    else if (data.action === 'ROUTINE_LOG') {
      updateDailyRow(ss, "Routine_Logs", [now.setHours(0,0,0,0), data.water, data.sleep, data.steps, data.screen, data.sick, data.tired, data.fat, data.waterContent, data.mood, data.muscle, data.ldl, data.hdl]);
    }
    else if (data.action === 'EXERCISE_LOG') {
      updateDailyRow(ss, "Exercise_Logs", [now.setHours(0,0,0,0), data.pushups, data.squats, data.pistol, data.cardio, data.crunches, data.twists]);
    }
    return ContentService.createTextOutput("Success");
  } catch (err) {
    return ContentService.createTextOutput("Error: " + err.message);
  }
}

function updateDailyRow(ss, sheetName, rowData) {
  const sheet = ss.getSheetByName(sheetName);
  const values = sheet.getDataRange().getValues();
  const todayStr = Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd");
  let foundRow = -1;

  for (let i = 1; i < values.length; i++) {
    var cellValue = values[i][0];
    
    if (cellValue) {
      // Format the sheet's date into IST for a fair comparison
      var rowDateStr = Utilities.formatDate(new Date(cellValue), TIMEZONE, "yyyy-MM-dd");
      
      // Store comparison string for debugging
      // debugInfo += "[" + rowDateStr + " vs " + todayStr + "]";

      if (rowDateStr === todayStr) {
        foundRow = i + 1;
        break;
      }
    }
  }

  if (foundRow !== -1) {
    // Update numerical values, skip date (index 0)
    for (let j = 1; j < rowData.length; j++) {
      if (!isNaN(rowData[j])) {
        const currentVal = Number(sheet.getRange(foundRow, j + 1).getValue()) || 0;
        sheet.getRange(foundRow, j + 1).setValue(currentVal + Number(rowData[j]));
      } else {
        sheet.getRange(foundRow, j + 1).setValue(rowData[j]);
      }
    }
  } else {
    rowData[0] = new Date();
    rowData[0].setHours(0,0,0,0);
    sheet.appendRow(rowData);
  }
}