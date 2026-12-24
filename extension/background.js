async function getConfig(){return await chrome.storage.local.get(["serverUrl","deviceToken"]);}
async function sendResult(server, token, commandId, output, error) {
  await fetch(server + "/api/device/result", {
    method: "POST",
    headers: {"content-type":"application/json","authorization":"Bearer " + token},
    body: JSON.stringify({command_id:commandId,output,error})
  });
}
async function execute(command) {
  const tabs = await chrome.tabs.query({active:true,lastFocusedWindow:true});
  const tab = tabs[0];
  if (!tab) throw new Error("No active tab");
  const action = command.action, p = command.params || {};
  if (action === "get_tab_info") {
    const [{result}] = await chrome.scripting.executeScript({
      target:{tabId:tab.id},
      func:()=>{
        let text = (document.body?.innerText || "").slice(0,4000);
        // Do not expose temporary pairing codes or obvious secrets in page text.
        text = text.replace(/(pair(?:ing)?\\s*code\\s*[:：]\\s*)\\d{4,8}/gi, "$1[REDACTED]");
        text = text.replace(/(admin[_ -]?token\\s*[:：]\\s*)[^\\s]+/gi, "$1[REDACTED]");
        return {title:document.title,url:location.href,text};
      }
    });
    return result;
  }
  if (action === "navigate") {
    if (!/^https?:\/\//i.test(p.url||"")) throw new Error("Only http/https URLs are allowed");
    await chrome.tabs.update(tab.id,{url:p.url});
    return {navigated:true};
  }
  if (action === "click") {
    const [{result}] = await chrome.scripting.executeScript({
      target:{tabId:tab.id},
      func:(selector)=>{const e=document.querySelector(selector);if(!e)throw new Error("Selector not found");e.click();return {clicked:true,tag:e.tagName};},
      args:[p.selector]
    });
    return result;
  }
  if (action === "type_text") {
    const [{result}] = await chrome.scripting.executeScript({
      target:{tabId:tab.id},
      func:(text)=>{
        const e=document.activeElement;
        if(!e || !(e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) || e.type==="password") throw new Error("Focus a non-password input or textarea first");
        const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),"value")?.set;
        setter?setter.call(e,text):e.value=text;
        e.dispatchEvent(new Event("input",{bubbles:true}));
        e.dispatchEvent(new Event("change",{bubbles:true}));
        return {typed:true};
      },
      args:[String(p.text||"")]
    });
    return result;
  }
  if (action === "scroll") {
    const direction = p.direction === "up" ? "up" : "down";
    await chrome.scripting.executeScript({
      target:{tabId:tab.id},
      func:(d)=>window.scrollBy({top:(d==="up"?-1:1)*Math.round(window.innerHeight*.75),behavior:"smooth"}),
      args:[direction]
    });
    return {scrolled:direction};
  }
  throw new Error("Unsupported action");
}
let polling = false;
async function pollOnce() {
  if (polling) return;
  polling = true;
  try {
    const c = await getConfig();
    if (!c.serverUrl || !c.deviceToken) return;
    const response = await fetch(c.serverUrl + "/api/device/poll", {
      headers:{authorization:"Bearer " + c.deviceToken}
    });
    if (!response.ok) return;
    const payload = await response.json();
    if (!payload.command) return;
    try {
      const output = await execute(payload.command);
      await sendResult(c.serverUrl,c.deviceToken,payload.command.id,output,null);
    } catch (e) {
      await sendResult(c.serverUrl,c.deviceToken,payload.command.id,null,e.message || "Command failed");
    }
  } catch (e) {
    // A later alarm retries transient network or browser errors.
  } finally {
    polling = false;
  }
}
chrome.alarms.create("kiwi-bridge-poll",{periodInMinutes:0.5});
chrome.alarms.onAlarm.addListener(alarm=>{
  if (alarm.name === "kiwi-bridge-poll") pollOnce();
});
chrome.runtime.onInstalled.addListener(()=>chrome.alarms.create("kiwi-bridge-poll",{periodInMinutes:0.5}));
chrome.runtime.onStartup.addListener(()=>chrome.alarms.create("kiwi-bridge-poll",{periodInMinutes:0.5}));
