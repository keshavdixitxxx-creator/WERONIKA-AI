// Explicit, local-only grocery commands. No model output is executed or stored here.
export const GROCERY_KEY = 'weronika.grocery-list.v1';
const MAX_ITEMS = 100;
const MAX_ITEM_LENGTH = 100;

function extractItems(value) {
  return value.split(/\s*,\s*|\s+and\s+/i).map(item => item.trim().replace(/[.!?]+$/, '').trim()).filter(Boolean);
}
export function parseGroceryCommand(input) {
  const text = String(input || '').trim();
  if (/^(?:please\s+)?(?:show|read|list|what(?:'s| is)(?: on)?)\s+(?:me\s+)?(?:my |the )?(?:grocery|shopping) list[?.!]*$/i.test(text) || /^(?:what(?:'s| is) on )?(?:my |the )?(?:grocery|shopping) list[?.!]*$/i.test(text)) return {action:'show'};
  if (/^(?:please\s+)?(?:clear|empty|delete)\s+(?:my |the )?(?:grocery|shopping) list[?.!]*$/i.test(text)) return {action:'clear'};
  let match = text.match(/^(?:please\s+)?add\s+(.+?)\s+to\s+(?:my |the )?(?:grocery|shopping) list[?.!]*$/i);
  if (match) return {action:'add', items:extractItems(match[1])};
  match = text.match(/^(?:please\s+)?(?:remove|delete)\s+(.+?)\s+from\s+(?:my |the )?(?:grocery|shopping) list[?.!]*$/i);
  if (match) return {action:'remove', items:extractItems(match[1])};
  return null;
}
export function createGroceryList(getStorage = () => localStorage) {
  function storage() {
    try { const store = getStorage(); if (!store) throw new Error(); return store; }
    catch { throw new Error('Browser storage is unavailable. Your grocery list was not changed.'); }
  }
  function read() {
    let raw;
    try { raw = storage().getItem(GROCERY_KEY); }
    catch { throw new Error('Browser storage is unavailable. Your grocery list was not changed.'); }
    if (raw === null) return [];
    let items;
    try { items = JSON.parse(raw); } catch { throw new Error('The stored grocery list could not be read. It was not overwritten.'); }
    if (!Array.isArray(items) || items.length > MAX_ITEMS || items.some(item => typeof item !== 'string' || !item.trim() || item.length > MAX_ITEM_LENGTH || /[\u0000-\u001f\u007f]/.test(item))) throw new Error('The stored grocery list could not be read. It was not overwritten.');
    return items;
  }
  function write(items) {
    try { storage().setItem(GROCERY_KEY, JSON.stringify(items)); }
    catch { throw new Error('I could not save the grocery list. It was not changed.'); }
  }
  function apply(command) {
    const items = read();
    if (command.action === 'show') return {message:items.length ? `Your grocery list (${items.length}):\n${items.map((item, i) => `${i + 1}. ${item}`).join('\n')}` : 'Your grocery list is empty. Say “add milk and bread to my grocery list”.'};
    if (command.action === 'clear') {
      if (!items.length) return {message:'Your grocery list is already empty.'};
      return {message:`Clear all ${items.length} items from your grocery list? Confirm below.`, clearSnapshot: JSON.stringify(items)};
    }
    if (!['add','remove'].includes(command.action) || !Array.isArray(command.items) || !command.items.length || command.items.length > 20 || command.items.some(item => typeof item !== 'string' || !item.trim() || item.length > MAX_ITEM_LENGTH || /[\u0000-\u001f\u007f]/.test(item))) throw new Error('Give up to 20 grocery items, each under 100 characters. Nothing was changed.');
    let updated = [...items];
    const changed = [], skipped = [];
    for (const item of command.items) {
      const index = updated.findIndex(existing => existing.toLocaleLowerCase() === item.toLocaleLowerCase());
      if (command.action === 'add') {
        if (index >= 0) skipped.push(item); else { updated.push(item); changed.push(item); }
      } else {
        if (index < 0) skipped.push(item); else { changed.push(updated[index]); updated.splice(index, 1); }
      }
    }
    if (updated.length > MAX_ITEMS) throw new Error('The grocery list can hold up to 100 items. Nothing was changed.');
    if (changed.length) write(updated);
    const verb = command.action === 'add' ? 'Added' : 'Removed';
    const missing = command.action === 'add' ? 'Already on the list' : 'Not found';
    const message = [changed.length ? `${verb}: ${changed.join(', ')}.` : 'Nothing changed.', skipped.length ? `${missing}: ${skipped.join(', ')}.` : '', `Your list has ${updated.length} item${updated.length === 1 ? '' : 's'}.`].filter(Boolean).join(' ');
    return {message};
  }
  function confirmClear(snapshot) {
    const current = read();
    if (JSON.stringify(current) !== snapshot) throw new Error('The grocery list changed since you asked. Nothing was cleared; ask again to review it.');
    write([]);
    return 'Your grocery list is empty now.';
  }
  return {apply, confirmClear};
}
