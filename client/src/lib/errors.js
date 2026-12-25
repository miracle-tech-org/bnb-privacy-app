// Turns wallet, RPC and contract errors into one short sentence a person can act on.
const CONTRACT_ERRORS = {
  NotOwner: 'Only the company owner can do this.',
  UnknownCompany: 'This company does not exist.',
  EmptyName: 'Enter a company name (up to 64 characters).',
  InvalidEmployee: 'Enter a valid employee address (not your own).',
  AlreadyEmployed: 'This person is already on the payroll.',
  NotEmployed: 'This person is not on the payroll.',
  TooManyEmployees: 'A company can have at most 100 employees.',
  InvalidRange: 'Invalid payroll batch.',
  NotOperator: 'Authorize the payroll contract to pay from your balance first (setup step 3).',
  AmountNotAllowed: 'The payroll contract may not use this amount.',
  CooldownActive: 'You already claimed test tokens today. Try again tomorrow.',
  InvalidReceiver: 'Enter a valid recipient (not yourself).',
}

export function friendlyError(error) {
  const text = [error?.shortMessage, error?.message, error?.cause?.shortMessage, String(error ?? '')].join(' ')

  if (/user rejected|user denied|rejected the request/i.test(text)) return 'You cancelled the request in your wallet.'
  if (/insufficient funds|exceeds the balance of the account/i.test(text))
    return 'Not enough gas. Get some on the Wallet page.'
  for (const [name, message] of Object.entries(CONTRACT_ERRORS)) {
    if (text.includes(name)) return message
  }
  if (/not authorized to decrypt|not allowed|ACL/i.test(text)) return 'You are not allowed to decrypt this value.'
  if (/fetch failed|network|ECONNREFUSED/i.test(text)) return 'Network problem. Check your connection and try again.'
  return error?.shortMessage ?? error?.message ?? 'Something went wrong.'
}
