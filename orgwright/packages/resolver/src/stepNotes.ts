/**
 * Notes tab: one template per action, with <blanks> the Studio fills from the connected org
 * (fields of the selected object, picklist values, record types, apps, tabs, users…).
 * Every template is filled with its sample values and checked against the resolver by
 * test/stepNotes.test.mjs, so the Notes tab can never offer a step Orgwright does not understand.
 */

/** Where the Studio gets suggestions for a blank */
export type SlotSource =
  | 'text' // free text, with data token suggestions
  | 'field' // any field of the selected object
  | 'textField' // fields you type into (text, number, date, email…)
  | 'picklistField'
  | 'picklistValue' // values of the picklist chosen in the same step
  | 'multiPicklistField'
  | 'multiPicklistValue'
  | 'checkboxField'
  | 'lookupField'
  | 'stage' // values of the object's Stage / Status picklist
  | 'recordType'
  | 'app'
  | 'tab'
  | 'listView'
  | 'object'
  | 'user'
  | 'button'
  | 'recordTab'
  | 'relatedList'
  | 'variable'
  | 'number'
  | 'block';

export interface SlotDef {
  source: SlotSource;
  /** Value used by the parser test and as the input placeholder */
  sample: string;
  /** For picklistValue / multiPicklistValue: the blank in the same step holding the field */
  dependsOn?: string;
  /** Fixed suggestions when the org cannot supply any */
  options?: string[];
}

/** Every blank used in the templates. The name is what testers see between < and >. */
export const SLOTS: Record<string, SlotDef> = {
  value: { source: 'text', sample: 'Test {{unique}}' },
  'search text': { source: 'text', sample: 'Test' },
  'record name': { source: 'text', sample: 'Test Record' },
  'toast text': { source: 'text', sample: 'was created', options: ['was created', 'was saved', 'was deleted'] },
  'error text': { source: 'text', sample: 'Complete this field.', options: ['Complete this field.', 'We hit a snag.', 'Review the errors on this page.'] },
  field: { source: 'field', sample: 'Name' },
  'text field': { source: 'textField', sample: 'Name' },
  'picklist field': { source: 'picklistField', sample: 'Status' },
  'picklist value': { source: 'picklistValue', sample: 'Working', dependsOn: 'picklist field' },
  'multi-select field': { source: 'multiPicklistField', sample: 'Languages' },
  option: { source: 'multiPicklistValue', sample: 'English', dependsOn: 'multi-select field' },
  'checkbox field': { source: 'checkboxField', sample: 'Active' },
  'lookup field': { source: 'lookupField', sample: 'Parent' },
  stage: { source: 'stage', sample: 'Closed' },
  'record type': { source: 'recordType', sample: 'Standard' },
  app: { source: 'app', sample: 'Sales' },
  tab: { source: 'tab', sample: 'Cases' },
  'list view': { source: 'listView', sample: 'All Open' },
  object: { source: 'object', sample: 'Case' },
  user: { source: 'user', sample: 'Test User' },
  button: { source: 'button', sample: 'Edit', options: ['New', 'Edit', 'Save', 'Save & New', 'Cancel', 'Next', 'Previous', 'Finish', 'Delete', 'Clone', 'Submit', 'Close'] },
  'record tab': { source: 'recordTab', sample: 'Details', options: ['Details', 'Related', 'Activity', 'Chatter', 'News'] },
  'related list': { source: 'relatedList', sample: 'Contacts' },
  variable: { source: 'variable', sample: 'savedId', options: ['recordId', 'caseNumber', 'parentId'] },
  number: { source: 'number', sample: '1', options: ['1', '2', '3', '5'] },
  block: { source: 'block', sample: 'Login and open app' }
};

export interface StepTemplate {
  /** The step with <blanks>, e.g. Enter "<value>" in "<text field>" */
  template: string;
  /** What it does and what is easy to get wrong */
  note: string;
  /** Action the filled step must resolve to (checked by test); omit for steps expanded before parsing */
  expect?: string;
}

export interface StepTemplateSection {
  title: string;
  intro?: string;
  templates: StepTemplate[];
}

export interface NoteTip {
  title: string;
  body: string;
}

export const STEP_TEMPLATES: StepTemplateSection[] = [
  {
    title: 'Start: log in and open the app',
    intro: 'Usually the first steps of every test.',
    templates: [
      { template: 'Log in to Salesforce', note: 'Logs in with the org and the "Run as" user chosen at the top of the Studio.', expect: 'navigate_app' },
      { template: 'Open App Launcher and select "<app>"', note: 'Opens an app from the 9-dot App Launcher.', expect: 'navigate_app' },
      { template: 'Select "<tab>" tab', note: 'A tab in the app\'s navigation bar, as labelled there (usually plural).', expect: 'open_list' }
    ]
  },
  {
    title: 'Find a record',
    templates: [
      { template: 'Open <object> list', note: 'The object\'s list view. Use the object\'s singular label.', expect: 'open_list' },
      { template: 'Select list view "<list view>"', note: 'A list view from the list view dropdown.', expect: 'select_list_view' },
      { template: 'Open recent <object>', note: 'The most recently viewed record of that object.', expect: 'open_record' },
      { template: 'Search for "<search text>" and open first result', note: 'Global search at the top of Salesforce.', expect: 'global_search' },
      { template: 'Open record {{<variable>}}', note: 'A record saved by an earlier "Remember record Id as …" step.', expect: 'open_record' },
      { template: 'Click on <record tab> tab', note: 'Tabs inside a record page.', expect: 'activate_tab' }
    ]
  },
  {
    title: 'Buttons and popups',
    intro: 'After a step opens a popup, later steps act inside it.',
    templates: [
      { template: 'Click on "<button>" button', note: 'Any button by its text. Buttons hidden under the ▼ menu are found too.', expect: 'click_action' },
      { template: 'Select record type "<record type>"', note: 'The record type screen after New. Also clicks Next, so do not add a Next step after it.', expect: 'select_record_type' },
      { template: 'Save modal', note: 'Clicks Save / Confirm inside the open popup.', expect: 'save_modal' },
      { template: 'Close modal', note: 'Closes the open popup without saving.', expect: 'close_modal' }
    ]
  },
  {
    title: 'Fill in a form',
    intro: 'Field names are the labels on the form for the selected object.',
    templates: [
      { template: 'Enter "<value>" in "<text field>"', note: 'Text, number, currency (digits only), email, phone and date fields. Use {{unique}} to keep names unique.', expect: 'fill_field' },
      { template: 'Select "<picklist value>" from "<picklist field>" picklist', note: 'Only active values of that picklist are offered.', expect: 'select_picklist' },
      { template: 'Select "<record name>" in "<lookup field>" lookup', note: 'Searches the lookup and picks that record. The record must already exist.', expect: 'select_lookup' },
      { template: 'Check "<checkbox field>"', note: 'Ticks a checkbox field. Use Uncheck "…" to clear it.', expect: 'set_checkbox' },
      { template: 'Move "<option>" to chosen in "<multi-select field>"', note: 'Multi-select picklists with two boxes. Use "available" instead of "chosen" to move it back.', expect: 'dual_listbox' }
    ]
  },
  {
    title: 'Work on a saved record',
    templates: [
      { template: 'Mark stage as "<stage>"', note: 'Clicks a stage on the path bar and marks it current. Add "and mark as complete" to complete it.', expect: 'path_select' },
      { template: 'Inline edit "<field>" to "<value>"', note: 'Edits one field with the pencil icon on the record page, then saves.', expect: 'inline_edit' },
      { template: 'Change owner to "<user>"', note: 'The user\'s full name.', expect: 'change_owner' },
      { template: 'Submit for approval', note: 'Add: with comment "…" to fill the comment.', expect: 'submit_for_approval' },
      { template: 'Convert lead', note: 'Leads only, with the default convert options.', expect: 'convert_lead' },
      { template: 'Delete record', note: 'Deletes the open record and confirms. Test data only.', expect: 'delete_record' }
    ]
  },
  {
    title: 'Related lists and list views',
    templates: [
      { template: 'Open "<related list>" related list', note: 'The related list title on the record.', expect: 'related_list_open' },
      { template: 'Click "<button>" in "<related list>" related list', note: 'A button of that related list (New, Add…).', expect: 'related_list_action' },
      { template: 'Select record "<record name>"', note: 'Ticks that row\'s checkbox in a list view.', expect: 'select_list_records' },
      { template: 'Select first <number> records', note: 'Ticks the first rows, whatever they are. "Select all records" ticks every row.', expect: 'select_list_records' }
    ]
  },
  {
    title: 'Check the result',
    intro: 'End every test with at least one check.',
    templates: [
      { template: 'Verify toast "<toast text>"', note: 'Part of the green message is enough. Leave out names that change each run.', expect: 'assert_toast' },
      { template: 'Verify field "<field>" equals "<value>"', note: 'Reads the field on the record page.', expect: 'assert_field' },
      { template: 'Verify field "<field>" is not empty', note: 'For values you cannot predict: owner, auto numbers, dates.', expect: 'assert_field' },
      { template: 'Verify "<value>" is visible', note: 'Any text on the page.', expect: 'assert_visible' },
      { template: 'Verify "<related list>" related list has at least <number> records', note: 'Counts related records.', expect: 'assert_related_count' }
    ]
  },
  {
    title: 'Expect an error (negative tests)',
    intro: 'Set the test type to Negative in Details.',
    templates: [
      { template: 'Verify error "<error text>" on "<field>"', note: 'The red message under one field. Copy the text exactly, including the full stop.', expect: 'assert_field_error' },
      { template: 'Verify error "<error text>"', note: 'The error box at the top of the form (validation and duplicate rules).', expect: 'assert_field_error' }
    ]
  },
  {
    title: 'Permissions (choose the user in "Run as")',
    templates: [
      { template: 'Verify "<button>" button is not visible', note: 'The user cannot use that button.', expect: 'assert_not_visible' },
      { template: 'Verify field "<field>" is not visible', note: 'Field-level security hides it.', expect: 'assert_not_visible' },
      { template: 'Verify field "<field>" is read-only', note: 'Shown but not editable.', expect: 'assert_field_readonly' },
      { template: 'Verify field "<field>" is editable', note: 'The user can change it.', expect: 'assert_field_editable' }
    ]
  },
  {
    title: 'Test data, waits and reuse',
    templates: [
      { template: 'Create <object> record with Name "<value>" as <variable>', note: 'Creates data through the API before the UI steps; {{variable}} then holds its Id. Add more fields with: and Field "Value".', expect: 'api_create' },
      { template: 'Remember field "<field>" as <variable>', note: 'Saves a value from the page for later steps as {{variable}}.', expect: 'remember_value' },
      { template: 'Remember record Id as <variable>', note: 'Saves the open record\'s Id; reopen it with Open record {{variable}}.', expect: 'remember_value' },
      { template: 'Wait for page to load', note: 'Only for slow pages. Spinners are already waited for after each step.', expect: 'click_action' },
      { template: 'Use block "<block>"', note: 'Inserts a saved group of steps (Blocks button).' }
    ]
  }
];

/** Fills a template's <blanks> from a value map (missing blanks keep their sample value). */
export function fillTemplate(template: string, values: Record<string, string> = {}): string {
  return template.replace(/<([^<>]+)>/g, (_m, name: string) => {
    const v = values[name];
    return v !== undefined && v !== '' ? v : SLOTS[name]?.sample ?? name;
  });
}

/** Blank names used in a template, in order, without repeats. */
export function templateSlots(template: string): string[] {
  return [...new Set([...template.matchAll(/<([^<>]+)>/g)].map((m) => m[1]))];
}

export const NOTE_TIPS: NoteTip[] = [
  { title: 'Quotes', body: 'Keep names and values inside "double quotes". Text in quotes is used exactly and never spell-corrected.' },
  { title: 'Exact labels', body: 'Field, button and tab names must match the screen (capital letters do not matter). The blanks above list the real names from your org.' },
  { title: 'One action per step', body: 'One line = one action. Write "Enter …" and "Click on Save" as two steps.' },
  { title: 'Green is not a guarantee', body: 'Step check confirms Orgwright understood the sentence. Whether the element is on screen is only known at run time.' },
  { title: 'Unique and dynamic data', body: '{{unique}} {{random.email}} {{random.phone}} {{random.number}} {{today}} {{today+7}} {{now}}; data row columns as {{column}}.' },
  { title: 'Record type screen', body: 'Users with only one record type never see it; remove the record type step for them.' },
  { title: 'Popups, tabs, alerts', body: 'Steps follow popups and new browser tabs automatically. Browser "Are you sure?" boxes are accepted and logged.' },
  { title: 'When a step fails', body: 'The run pauses: click the right element in the Live Browser, or edit the step and press Retry step.' },
  { title: 'Sandbox only', body: 'Tests create and delete real records.' }
];
