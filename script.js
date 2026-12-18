// Function to process the text
function processText() {
    var inputText = document.getElementById("inputText").value;

    var datetimeRegex = /In\s+PACU\s+(\d{2}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})[^0-9]+Ready\s+for\s+Discharge\s+(\d{2}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})/i;

    var match = inputText.match(datetimeRegex);
    var patientHtml = patientDetailsHtml(inputText);

    if (match) {
        var startTime = parseDateTime(match[1]);
        var endTime = parseDateTime(match[2]);

        if (startTime && endTime) {
            var timeDifference = (endTime - startTime) / (1000 * 60); // Convert to minutes

            var formattedStartDate = formatDate(startTime);

            var dischargeMatch = inputText.match(/Discharge\s+from\s+PACU\s+(\d{2}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})/i);
            var dischargeTime = dischargeMatch ? parseDateTime(dischargeMatch[1]) : null;

            var outputDiv = document.getElementById("output");
            outputDiv.innerHTML = patientHtml + "Time in PACU: " + copyableField("timeInPacu", "Time in PACU", formatDateTimeRedcap(startTime)) + "<br>"
                + "Time Ready for Discharge: " + copyableField("timeReady", "Time Ready for Discharge", formatDateTimeRedcap(endTime)) + "<br>"
                + "Time Difference (minutes): " + timeDifference + "<br>"
                + "(Time Discharged from PACU: " + (dischargeTime ? formatDateTimeRedcap(dischargeTime) : "not found") + ")<br><br>"
                + "This date is a " + isWeekdayOrWeekend(startTime) + "<br>";
		document.getElementById("formattedDate").textContent = formattedStartDate;
		document.getElementById("redcapDate").textContent = formatDateRedcap(startTime);
		generatePostopDates(startTime);
        } else {
            var outputDiv = document.getElementById("output");
            outputDiv.innerHTML = patientHtml + '<span style="color: red; font-weight: bold;">⚠ Invalid date/time format.</span>';
            document.getElementById("formattedDate").textContent = "";
            document.getElementById("redcapDate").textContent = "";
            document.getElementById("postopDates").innerHTML = "";
        }
    } else {
        var outputDiv = document.getElementById("output");
        outputDiv.innerHTML = patientHtml + '<span style="color: red; font-weight: bold;">⚠ Times not found or not in the expected format.</span>';
        document.getElementById("formattedDate").textContent = "";
        document.getElementById("redcapDate").textContent = "";
        document.getElementById("postopDates").innerHTML = "";
    }
}

function patientDetailsHtml(inputText) {
    var nameMatch = inputText.match(/Pt\.\s*Name:[^\S\r\n]*([^\r\n]*)/i);
    var dobMatch = inputText.match(/D\.O\.B\.[^:]*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
    var urnMatch = inputText.match(/Med\s+Rec\s*#:\s*(\S+)/i);
    if (!nameMatch && !dobMatch && !urnMatch) {
        return "";
    }
    var name = nameMatch ? nameMatch[1].trim() : "not found";
    var dob = dobMatch
        ? copyableField("dob", "DOB", dobMatch[1].padStart(2, "0") + "-" + dobMatch[2].padStart(2, "0") + "-" + dobMatch[3])
        : "not found";
    var urn = urnMatch ? copyableField("urn", "URN", urnMatch[1]) : "not found";
    return "Patient Name: " + name + "<br>"
        + "DOB: " + dob + "<br>"
        + "URN: " + urn + "<br><br>";
}

function copyableField(id, label, value) {
    return '<span id="' + id + '">' + value + '</span>'
        + ' <button onclick="copyElementToClipboard(\'' + id + '\', \'' + label + '\')">Copy</button>';
}

function copyElementToClipboard(elementId, label) {
    var text = document.getElementById(elementId).textContent;
    if (text) {
        var tempTextArea = document.createElement("textarea");
        tempTextArea.value = text;
        document.body.appendChild(tempTextArea);
        tempTextArea.select();
        document.execCommand("copy");
        document.body.removeChild(tempTextArea);
        alert(label + " copied to clipboard!");
    }
}

function copyiEmrDate() {
    copyElementToClipboard("formattedDate", "iEMR date");
}

function copyRedcapDate() {
    copyElementToClipboard("redcapDate", "REDCap date");
}

function processAndCopy() {
    processText();
    copyiEmrDate();
}

function parseDateTime(datetimeString) {
    var parts = datetimeString.split(/\s+/);
    if (parts.length === 2) {
        var datePart = parts[0];
        var timePart = parts[1];
        var dateParts = datePart.split("/");
        if (dateParts.length === 3) {
            var day = parseInt(dateParts[0]);
            var month = parseInt(dateParts[1]);
            var year = parseInt("20" + dateParts[2]); // Assuming yy is in the 21st century
            var timeParts = timePart.split(":");
            if (timeParts.length === 3) {
                var hours = parseInt(timeParts[0]);
                var minutes = parseInt(timeParts[1]);
                var seconds = parseInt(timeParts[2]);
                return new Date(year, month - 1, day, hours, minutes, seconds);
            }
        }
    }
    return null;
}

var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
var DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

function formatDate(date) {
    var day = String(date.getDate()).padStart(2, "0");
    var monthAbbrev = MONTHS[date.getMonth()];
    var year = date.getFullYear();
    return day + "-" + monthAbbrev + "-" + year;
}

function formatDateRedcap(date) {
    var day = String(date.getDate()).padStart(2, "0");
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var year = date.getFullYear();
    return day + "-" + month + "-" + year;
};

function formatDateTimeRedcap(date) {
    var hours = String(date.getHours()).padStart(2, "0");
    var minutes = String(date.getMinutes()).padStart(2, "0");
    return formatDateRedcap(date) + " " + hours + ":" + minutes;
}


function generatePostopDates(startDate) {
    var labels = [
        "Date of surgery",
        "Day 1 post op",
        "Day 2 post op",
        "Day 3 post op",
        "Day 4 post op",
        "Day 5 post op"
    ];
    var html = "<br>";
    for (var i = 0; i < labels.length; i++) {
        var d = new Date(startDate);
        d.setDate(d.getDate() + i);
        var formatted = formatDate(d);
        var id = "postop-" + i;
        html += '<div>' + labels[i] + ': <span id="' + id + '">' + formatted + '</span>'
              + ' (' + DAYS[d.getDay()] + ')'
              + ' <button onclick="copyElementToClipboard(\'' + id + '\', \'' + labels[i] + '\')">Copy</button></div>';
    }
    document.getElementById("postopDates").innerHTML = html;
}

function isWeekdayOrWeekend(date) {
    const dayOfWeek = date.getDay();
    const dayName = DAYS[dayOfWeek];
    if (dayOfWeek === 0 || dayOfWeek === 6) {
        return "***" + dayName + "***";
    } else {
        return dayName;
    }
}


document.getElementById("processButton").addEventListener("click", processText);
document.getElementById("processAndCopyButton").addEventListener("click", processAndCopy);
document.getElementById("clearButton").addEventListener("click", function() {
    document.getElementById("inputText").value = "";
    document.getElementById("output").innerHTML = "";
    document.getElementById("formattedDate").textContent = "";
    document.getElementById("redcapDate").textContent = "";
    document.getElementById("postopDates").innerHTML = "";
});
