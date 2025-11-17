// Variables
const sendButton = document.querySelector("#button-addon2");
const conversationHistory = document.querySelector("#conversation-history");
const userInput = document.querySelector("#user-input");
const greetingContainer = document.querySelector("#greeting");
const darkThemeButton = document.querySelector("#dark-button");
const lightThemeButton = document.querySelector("#light-button");
const clearHistoryButton = document.querySelector("#clear-history-button");
let chatHistory;
let theme;

// Event listener for clear history button
clearHistoryButton.addEventListener("click", () => {
  localStorage.removeItem("chatHistory");
  localStorage.removeItem("interests");
  location.reload();
})

// Event listener for when send is pressed
sendButton.addEventListener("click", () => {
  if(userInput.value.trim() === ""){
    return;
  }
  sendMessage(userInput.value);
  userInput.value = "";
});

// Event listener for light button
lightThemeButton.addEventListener("click", () => {
  theme = "light"
  localStorage.setItem("theme", theme);
  document.body.className = theme;
});

// Event listener for dark button
darkThemeButton.addEventListener("click", () => {
  theme = "dark"
  localStorage.setItem("theme", theme);
  document.body.className = theme;
});

// Event listener upon page reload
document.addEventListener("DOMContentLoaded", () => {

  // Variables
  let name = localStorage.getItem("userName");
  theme = localStorage.getItem("theme");

  // Name configuration
  if(!name || name === "null"){
    name = null;
    while(!name){
      name = prompt("REQUIRED: What's your name?");
    }
    localStorage.setItem("userName", name);
  }

  // Greeting
  let greetingText = document.createElement("h1");
  greetingText.textContent = "Hi, " + name;
  greetingContainer.appendChild(greetingText);

  // Theme configuration
  if(!theme || theme === "null"){
    theme = "light";
    localStorage.setItem("theme", theme);
  }
  document.body.className = theme;
  
  // History configuration
  if(localStorage.getItem("chatHistory")){
    // Populates UI with previous chatHistory
    chatHistory = JSON.parse(localStorage.getItem("chatHistory"));
    for(let i = 0; i < chatHistory.length; i++){
      if(chatHistory[i].sender != "User"){
        createMessage(conversationHistory, chatHistory[i].sender, chatHistory[i].message, chatHistory[i].redirect)
      } else {
        createMessage(conversationHistory, chatHistory[i].sender, chatHistory[i].message, redirect = null)
      }
    }
  }

});

// sendMessage() that communitcates with server.js for chatbot responses
async function sendMessage(userInput) {

  // Variables
  let userName = localStorage.getItem("userName");
  let chatbotName = "Henri!AI"

  // Updates UI with userInput
  createMessage(conversationHistory, userName, userInput, redirect = null);

  // Promise to server
  const response = await fetch("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json"},
    body: JSON.stringify({userMessage: userInput})
  });

  // Expect an object with .message .redirect and .interest
  const data = await response.json();
  // Extract info and store it to localStorage
  getInterests(data.interest);
  let redirectWrapper = { value: data.redirect };
  chatbotResponse = makeResponseCustomized(data.message, data.interest, redirectWrapper);
  chatbotRedirect = redirectWrapper.value;

  // Updates UI with server's response
  createMessage(conversationHistory, chatbotName, chatbotResponse, chatbotRedirect);

  // Check chatHistory
  chatHistory = JSON.parse(localStorage.getItem("chatHistory"));
  if(chatHistory === null){
    chatHistory = [];
  }

  // Entries
  let userEntry = { sender: userName, message: userInput, redirect: "" };
  let chatEntry = { sender: chatbotName, message: chatbotResponse, redirect: chatbotRedirect };

  // Updates localStorage
  chatHistory.push(userEntry);
  chatHistory.push(chatEntry);
  localStorage.setItem("chatHistory", JSON.stringify(chatHistory));

};

// getInterests() to update the users count for keywords for customizable responses
function getInterests(userInterest){

  // Checks interests in localStorage
  let userInterests = JSON.parse(localStorage.getItem("interests"));
  if(userInterests === null){
    userInterests = [];
  }

  // Checks current contents, if already there, increment, else create a new entry with counter = 1
  let existingInterests = userInterests.find(i => i.name === userInterest);
  if(existingInterests){
    existingInterests.counter += 1;
  } else {
    userInterests.push( {name: userInterest, counter: 1});
  }

  // Updates localStorage
  localStorage.setItem("interests", JSON.stringify(userInterests));

}

// makeResponseCustomized() to take context from localStorage and customize responses
function makeResponseCustomized(chatbotResponse, userInterest, redirectWrapper = null){

  // Checks a users interests
  let userInterests = JSON.parse(localStorage.getItem("interests"));

  // If its empty, return early, else run conditionials to see if we customize a message
  if(userInterests === null || userInterests.length === 0){
    return chatbotResponse;
  } else {

    // The interest key with the highest counter value
    let top = userInterests.reduce((a, b) => a.counter > b.counter ? a : b);

    if(userInterest == "joke" && userInterest == top.name && top.counter >= 2){
      return chatbotResponse + " I'm out of jokes man. Stop asking me";
    }
    if(userInterest == "about" && userInterest == top.name && top.counter == 2){
      return chatbotResponse + " Why are you so interested";
    }
    if(userInterest == "about" && userInterest == top.name && top.counter >= 3){
      redirectWrapper.value = 'https://henriceriocain.ca/';
      return chatbotResponse + " Fine fine heres my portfolio.";
    }
    
    // If not eligible, the message stays the same
    return chatbotResponse;
  }

}

// createMessage() to create the UI of a message
function createMessage(conversationHistory, sender, message, redirect = null){

  // Creates the html elements with their textContents
  const div = document.createElement("div");
  const h3 = document.createElement("h3");
  const p = document.createElement("p");
  h3.textContent = sender;
  p.textContent = message;
  div.appendChild(h3);
  div.appendChild(p);
  if(redirect){
    const link = document.createElement("a");
    link.href = redirect;
    link.textContent = "Click Me!";
    div.appendChild(link);
  }
  
  // Styles
  div.classList.add("p-3", "mb-2", "rounded", "shadow-sm");
  if (sender != "Henri!AI") {
    div.classList.add("align-self-end", "align-items-end", "bg-primary", "text-white", "d-flex", "flex-column");
    div.style.borderBottomRightRadius = "0.3rem";
  } else {
    div.classList.add("align-self-start", "align-items-start", "bg-light", "text-dark", "d-flex", "flex-column");
    div.style.borderBottomLeftRadius = "0.3rem";
  }
  h3.classList.add("fw-semibold");
  h3.style.fontSize = "0.7rem";
  h3.style.opacity = "0.7";
  h3.style.marginBottom = "0.25rem";
  p.classList.add("mb-0");
  p.style.fontSize = "0.95rem";
  if (redirect) {
    const link = div.querySelector("a");
    link.classList.add("d-block", "mt-2", "text-decoration-underline");
    link.style.fontSize = "0.8rem";
  }

  // Appends it to conversationHistory
  conversationHistory.appendChild(div);

}

