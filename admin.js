(() => {
"use strict";
// Confirm the actual existing Bookstore Manager filename before deployment.
const BOOKSTORE_MANAGER_PATH = "/bookstore-manager.html";
const $ = id => document.getElementById(id);
const loginPanel = $("loginPanel"), dashboardPanel = $("dashboardPanel");
const loginButton = $("loginButton"), loginStatus = $("loginStatus"), dashStatus = $("dashStatus");
function showStatus(node, message, type="") { node.textContent=message||""; node.className=("status "+type).trim(); }
async function api(method, body) {
  const options={method,credentials:"same-origin",headers:{}};
  if(body!==undefined){options.headers["Content-Type"]="application/json";options.body=JSON.stringify(body);}
  const response=await fetch("/api/admin-login",options);
  let data={};try{data=await response.json();}catch(_){}
  return {response,data};
}
$("loginForm").addEventListener("submit",async event=>{
  event.preventDefault();const password=$("password").value;if(!password)return;
  loginButton.disabled=true;loginButton.textContent="Signing in…";showStatus(loginStatus,"Checking administrator credentials…");
  try{
    const {response,data}=await api("POST",{password});
    if(!response.ok||!data.success){showStatus(loginStatus,data.message||"Login failed. Please try again.","error");return;}
    $("password").value="";loginPanel.style.display="none";dashboardPanel.style.display="block";
    showStatus(dashStatus,data.message||"Administrator login successful.","ok");
  }catch(_){showStatus(loginStatus,"Unable to reach the login service. Check your connection and try again.","error");}
  finally{loginButton.disabled=false;loginButton.textContent="Sign in";}
});
$("openManager").addEventListener("click",()=>{window.location.href=BOOKSTORE_MANAGER_PATH;});
$("logoutButton").addEventListener("click",async()=>{
  const button=$("logoutButton");button.disabled=true;
  try{
    const {response,data}=await api("DELETE");
    if(!response.ok||!data.success){showStatus(dashStatus,data.message||"Could not complete logout.","error");return;}
    dashboardPanel.style.display="none";loginPanel.style.display="block";showStatus(loginStatus,"You have been logged out.","ok");
  }catch(_){showStatus(dashStatus,"Logout request failed. Please try again.","error");}
  finally{button.disabled=false;}
});
})();
