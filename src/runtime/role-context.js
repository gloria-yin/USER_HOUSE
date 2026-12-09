export const ROLE_DEFAULTS = {
  roleKey:'', cardId:'', cardName:'', roleUpdatedAt:0,
  charName:'', avatarUrl:'', defaultAvatarUrl:'', characterAvatar:'',
  charDescriptionSnapshot:'', characterCardSnapshot:null,
  charDescMode:'auto', manualCharPersona:'', charPersona:'',
  userName:'{{user}}', userPersona:'', userDescSource:'manual',
  userDescriptionSnapshot:'', chatSnapshot:'',
  injectUserDesc:true, injectCharDesc:true, injectChat:false,
  selectedWorldEntries:[], selectedWorldKeys:[], selectedWorldPresetName:'',
  worldText:'', worldView:'', summaryId:'', summarySnapshot:null,
  specialLanguageEnabled:false, specialLanguage:'', intimacyMode:false,
  breakLimitPrompt:'', lazyWorldInject:false, worldAutoMountMode:'',
  builtinPetCaretaker:'', roleContextVersion:2,
};

function cloneRoleValue(value) {
  if (Array.isArray(value)) return value.map(cloneRoleValue);
  if (!value || typeof value !== 'object') return value;
  const copy = {};
  for (const [key, item] of Object.entries(value)) copy[key] = cloneRoleValue(item);
  return copy;
}

export function isolatedRole(source = {}, name = '') {
  const role = {};
  for (const [key, fallback] of Object.entries(ROLE_DEFAULTS)) {
    role[key] = cloneRoleValue(source[key] === undefined ? fallback : source[key]);
  }
  role.charName = name || source.charName || source.name || '';
  role.roleContextVersion = 2;
  return role;
}

export function freshRoleSourceForCard(binding = {}, name = '', options = {}) {
  return {
    cardId:String(binding.cardId || ''),
    cardName:String(binding.cardName || ''),
    characterAvatar:String(binding.characterAvatar || ''),
    roleKey:String(options.roleKey || ''),
    roleUpdatedAt:Number(options.roleUpdatedAt ?? Date.now()),
    charName:String(name || binding.cardName || ''),
    userDescSource:'auto',
    breakLimitPrompt:String(options.breakLimitPrompt || ''),
  };
}

export function withRoleContext(shared, role) {
  // Empty role fields are intentional; never inherit another role's defaults.
  return Object.assign({}, shared, isolatedRole(role));
}

export function characterCardText(character) {
  const data = character?.data || character || {};
  return ['name', 'description', 'personality', 'scenario', 'first_mes',
    'mes_example', 'system_prompt', 'post_history_instructions',
    'alternate_greetings', 'character_book', 'extensions', 'creator_notes']
    .filter(key => data[key] !== undefined && data[key] !== '')
    .map(key => key + ': ' + (typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key])))
    .join('\n\n');
}
