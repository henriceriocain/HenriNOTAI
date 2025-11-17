// Modules
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Variables
let historyFile = path.join(__dirname, "chatlog.csv");

// writeToHistory() to write each interaction in scain/chatlog.csv
function writeToHistory(timestamp, userMessage, chatbotResponse){
  let line = timestamp + "," + userMessage + "," + chatbotResponse + "\n";
  fs.appendFile(historyFile, line, (err) => {
    if(err){
      console.log(err);
    }
  });
}

// Server configuration
const server = http.createServer((req, res) => {

  // Variables
  const pathName = url.parse(req.url).pathname;
  let filePath;

  // /GET endpoint
  if((req.method === "GET" && pathName === "/") || (req.method === "GET" && pathName === "/public/index.html") || (req.method === "GET" && pathName === "/scain/public/index.html")) {
    filePath = path.join(__dirname, "public", "index.html");
    fs.readFile(filePath, (err, data) => {
      if(err){
        res.writeHead(500, { "Content-Type": "text/plain" });
        return res.end("Server error in reading file");
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(data);
    })
  }

  // GET/script.js endpoint
  if(req.method === "GET" && pathName === "/scain/public/script.js"){
    filePath = path.join(__dirname, "public", "script.js");
    fs.readFile(filePath, (err, data) => {
      if(err){
        res.writeHead(500, { "Content-Type": "text/plain" });
        return res.end("Server error in reading file");
      }
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(data);
    });
  }

  // /chat endpoint
  if(req.method === "POST" && pathName === "/chat"){

    // Status code
    res.statusCode = 200;

    // Getting the userInput
    let body = "";
    let userMessage;
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {

      // Variables
      const data = JSON.parse(body);
      userMessage = data.userMessage.toLowerCase().trim().replaceAll(",", "");


      // Chatbot logic

      // Variables
      const userMessageArray = userMessage.split(" ");
      const responses = fs.readFileSync(path.join(__dirname, "responses.csv"), "utf8");
      const responsesLines = responses.trim().split("\n");
      let extractedResponses = Array.from({ length: responsesLines.length }, () => Array(3).fill(0));

      // Forloop to extract values and place into the 2d array
      for(let i = 0; i < responsesLines.length; i++){
        let extractedLine = responsesLines[i].split(",");
        extractedResponses[i][0] = extractedLine[0];
        extractedResponses[i][1] = extractedLine[1];
        if(extractedLine[2] == ""){
          extractedResponses[i][2] = "";
        } else {
          extractedResponses[i][2] = extractedLine[2];
        }
      }

      // keywordHits to track which index has occurances
      let keywordHits = Array(extractedResponses.length).fill(0);

      // Nested forloop to calculate the highest hit word
      for(let i = 0; i < userMessageArray.length; i++){
        for(let j = 0; j < extractedResponses.length; j++){
          if(userMessageArray[i] == extractedResponses[j][0]){
            keywordHits[j] += 1;
          }
        }
      }

      // Forloop to get highest index
      let highestKeywordHitsIndex = 0;
      for(let i = 1; i < keywordHits.length; i++){
        if(keywordHits[highestKeywordHitsIndex] < keywordHits[i]){
          highestKeywordHitsIndex = i;
        }
      }

      // Base case
      if(keywordHits[highestKeywordHitsIndex] == 0){

        // Writes to history and returns to user
        writeToHistory(Date.now(), userMessage, "I didn't catch that.");
        res.end(JSON.stringify( {message: "I didn't catch that.", redirect: ""} ));

      } else {

        // Now return that index's answer
        let userInterest = extractedResponses[highestKeywordHitsIndex][0];
        let chatbotResponseText = extractedResponses[highestKeywordHitsIndex][1];
        let chatbotResponseLink = extractedResponses[highestKeywordHitsIndex][2];
        writeToHistory(Date.now(), userMessage, chatbotResponseText);
        res.end(JSON.stringify( {message: chatbotResponseText, redirect: chatbotResponseLink, interest: userInterest} ));
      
      }
    });
  }

  // /help.html endpoint
  if((req.method === "GET" && pathName === "/help.html") || (req.method === "GET" && pathName === "/pages/help.html") || (req.method === "GET" && pathName === "/scain/pages/help.html")) {
    filePath = path.join(__dirname, "pages", "help.html");
    fs.readFile(filePath, (err, data) => {
      if(err){
        res.writeHead(500, { "Content-Type": "text/plain" });
        return res.end("Server error in reading file");
      }
      res.writeHead(200, {"Content-Type": "text/html"});
      res.end(data);
    });
  }

  // /about.html endpoint
  if((req.method === "GET" && pathName === "/about.html") || (req.method === "GET" && pathName === "/pages/about.html") ||  (req.method === "GET" && pathName === "/scain/pages/about.html")){
    filePath = path.join(__dirname, "pages", "about.html");
    fs.readFile(filePath, (err, data) => {
      if(err){
        res.writeHead(500, { "Content-Type": "text/plain" });
        return res.end("Server error in reading file");
      }
      res.writeHead(200, {"Content-Type": "text/html" });
      res.end(data);
    });
  }

  // Checking each GET request
  if(req.method === "GET"){
    console.log(pathName);
  }

});

// listen() to use the server
server.listen(8000, 'localhost', () => {
  console.log("Server running at http://localhost:8000");
});