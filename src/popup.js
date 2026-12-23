const $ = id => document.getElementById(id);
chrome.storage.sync.get({indent:'2',semi:true,singleQuotes:false},()=>{});
$('settings').addEventListener('click',()=>chrome.tabs.create({url:chrome.runtime.getURL('options.html')}));
function status(msg,type=''){ $('status').textContent=msg; $('status').className='status '+type; }

async function sendToPage(tabId, message) {
  // Inject on demand as a fallback for pages/frames where the automatic content
  // script did not start. The popup click grants activeTab access for this tab.
  const injected = await chrome.scripting.executeScript({
    target: {tabId, allFrames: true},
    files: ['src/formatter.js','src/content.js']
  });
  const frameIds = [...new Set((injected || []).map(x => x.frameId))];
  let delivered = false;
  for (const frameId of frameIds) {
    try {
      await chrome.tabs.sendMessage(tabId, message, {frameId});
      delivered = true;
    } catch (_) {}
  }
  if (!delivered) throw new Error('No accessible page frame received the formatter. This may be a protected browser page or a restricted embedded editor.');
}

$('format').addEventListener('click', async () => {
  const language = $('language').value;
  chrome.tabs.query({active:true,currentWindow:true}, async tabs => {
    const tab = tabs[0];
    if (!tab?.id) return status('No active tab found.','error');
    try {
      await sendToPage(tab.id,{type:'CODEFORMAT_FORMAT',language});
      status('CodeFormat is ready. Check the page for the formatting preview.','success');
    } catch (error) {
      status(error.message || 'Could not access this page.','error');
    }
  });
});
$('copy').addEventListener('click', async () => {
  chrome.tabs.query({active:true,currentWindow:true}, async tabs => {
    const tab = tabs[0];
    if (!tab?.id) return status('No active tab found.','error');
    try {
      await sendToPage(tab.id,{type:'CODEFORMAT_COPY'});
      status('Copy action sent to the page.','success');
    } catch (error) {
      status('Open a CodeFormat preview first, then try Copy.','error');
    }
  });
});
