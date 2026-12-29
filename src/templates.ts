import { blank, newField, project, type Color, type Field, type Screen, type Project } from './model'

function layout(name: string, title: string) {
  const m = blank(name)
  function add(f: Field) {
    m.fields.push(f)
    return f
  }
  function label(row: number, col: number, value: string, color: Color = 'TURQUOISE') {
    return add({ ...newField('label', row, col), value, color, length: value.length })
  }
  function line(row: number, col = 4, length = 74) {
    add({ ...newField('line', row, col), length })
  }
  function out(
    row: number,
    col: number,
    name: string,
    value: string,
    length = value.length,
    color: Color = 'GREEN',
  ) {
    return add({ ...newField('output', row, col), name, value, length, color })
  }
  function input(
    row: number,
    col: number,
    name: string,
    length: number,
    kind: 'input' | 'numeric' | 'password' = 'input',
  ) {
    return add({ ...newField(kind, row, col), name, length, ic: !m.fields.some((f) => f.ic) })
  }
  function section(row: number, text: string) {
    label(row, 4, text, 'YELLOW').intensity = 'BRT'
    line(row, text.length + 6, 72 - text.length)
  }
  function prompt(row: number, text: string, col = 4, width = 17) {
    const dots = ' .'.repeat(width)
    label(row, col, (text + ' ' + dots.slice((text.length + 1) % 2)).slice(0, width - 1) + ' :')
  }
  function footer(message: string, keys: string[]) {
    const f = out(20, 4, 'MESSAGE', message, 70, 'YELLOW')
    f.kind = 'message'
    line(22)
    keys.forEach((k, i) => {
      const col = 4 + Math.round(((73 - k.length) * i) / (keys.length - 1))
      const [key, action] = k.split('=')
      label(23, col, key, 'NEUTRAL').kind = 'key'
      label(23, col + key.length + 1, action, 'TURQUOISE').kind = 'key'
    })
  }
  label(2, 4, name, 'TURQUOISE')
  label(2, Math.round((80 - title.length) / 2) + 1, title, 'NEUTRAL').intensity = 'BRT'
  out(2, 68, 'SCRDATE', '06/15/2026', 10, 'TURQUOISE')
  line(3)
  return { m, input, out, section, prompt, footer, label }
}
function inquiry() {
  const { m, input, out, prompt, section, footer, label } = layout('CUSTINQ', 'CUSTOMER INQUIRY')
  prompt(5, 'Customer ID')
  input(5, 24, 'CUSTID', 10)
  label(5, 38, '(Enter a customer ID)', 'NEUTRAL')
  section(7, 'Customer details')
  prompt(9, 'First name')
  out(9, 24, 'FNAME', 'SARAH', 20)
  prompt(9, 'Last name', 46, 14)
  out(9, 62, 'LNAME', 'MITCHELL', 16)
  prompt(10, 'Date of birth')
  out(10, 24, 'DOB', '04/18/1985')
  prompt(10, 'Status', 46, 14)
  out(10, 62, 'STATUS', 'ACTIVE', 12)
  prompt(11, 'Account type')
  out(11, 24, 'ACCTYPE', 'PERSONAL', 16)
  prompt(11, 'Since', 46, 14)
  out(11, 62, 'SINCE', '03/12/2018')
  section(13, 'Contact information')
  prompt(15, 'Address')
  out(15, 24, 'ADDRESS', '1248 OAK STREET', 48)
  prompt(16, 'City')
  out(16, 24, 'CITY', 'AUSTIN', 20)
  prompt(16, 'State', 46, 14)
  out(16, 62, 'STATE', 'TX')
  prompt(17, 'Phone')
  out(17, 24, 'PHONE', '(512) 555-0148', 18)
  prompt(17, 'ZIP code', 46, 14)
  out(17, 62, 'ZIPCODE', '78701', 10)
  prompt(18, 'Email')
  out(18, 24, 'EMAIL', 'SARAH.MITCHELL@EXAMPLE.COM', 48)
  footer('Enter customer ID and press ENTER to search.', [
    'ENTER=Search',
    'PF3=Exit',
    'PF5=Refresh',
    'PF12=Cancel',
  ])
  return m
}
function menu() {
  const { m, input, label, footer } = layout('MAINMNU', 'MAIN MENU')
  label(6, 16, 'Select an option', 'YELLOW')
  ;['Customer inquiry', 'Update customer', 'Account summary', 'Transaction history', 'Exit'].forEach(
    (t, i) => {
      label(8 + i * 2, 17, String(i + 1).padStart(2, '0'), 'GREEN')
      label(8 + i * 2, 23, t, 'NEUTRAL')
    },
  )
  label(18, 16, 'Option . . :')
  input(18, 30, 'OPTION', 2, 'numeric')
  footer('Type an option number and press ENTER.', ['ENTER=Select', 'PF3=Exit', 'PF12=Cancel'])
  return m
}
function edit() {
  const { m, input, prompt, section, footer } = layout('CUSTUPD', 'UPDATE CUSTOMER')
  prompt(5, 'Customer ID')
  input(5, 24, 'EDITID', 10)
  section(7, 'Personal details')
  prompt(9, 'First name')
  input(9, 24, 'EDFIRST', 20)
  prompt(10, 'Last name')
  input(10, 24, 'EDLAST', 24)
  section(12, 'Contact information')
  prompt(14, 'Street')
  input(14, 24, 'EDADDR', 42)
  prompt(15, 'City')
  input(15, 24, 'EDCITY', 22)
  prompt(15, 'State', 49, 10)
  input(15, 62, 'EDSTATE', 2)
  prompt(16, 'ZIP code')
  input(16, 24, 'EDZIP', 5, 'numeric')
  prompt(17, 'Email')
  input(17, 24, 'EDEMAIL', 48)
  footer('Review changes before saving.', ['ENTER=Save', 'PF3=Exit', 'PF5=Reset', 'PF12=Cancel'])
  return m
}
function login() {
  const { m, input, label, footer } = layout('SIGNON', 'SYSTEM SIGN ON')
  label(7, 23, 'Welcome to Customer Services', 'YELLOW')
  label(10, 23, 'User ID  . . :')
  input(10, 40, 'USERID', 8)
  label(12, 23, 'Password . . :')
  input(12, 40, 'PASSWD', 12, 'password')
  label(16, 23, 'Authorized personnel only.', 'NEUTRAL')
  footer('Enter your credentials to continue.', ['ENTER=Sign on', 'PF3=Exit', 'PF12=Clear'])
  return m
}
function accounts() {
  const { m, input, out, section, label, footer } = layout('ACCTSUM', 'ACCOUNT SUMMARY')
  label(5, 4, 'Account number . :')
  input(5, 24, 'ACCNO', 12, 'numeric')
  section(7, 'Recent transactions')
  ;['Date', 'Description', 'Amount', 'Balance'].forEach((s, i) =>
    label(9, [4, 19, 50, 65][i], s, 'NEUTRAL'),
  )
  const data = [
    ['06/14', 'GROCERY MARKET', '-82.54', '2,361.40'],
    ['06/13', 'ONLINE TRANSFER', '+360.00', '2,443.94'],
    ['06/12', 'METRO TRANSIT', '-20.00', '2,083.94'],
    ['06/12', 'FUEL STATION', '-47.14', '2,103.94'],
    ['06/10', 'PAYROLL', '+1,200.00', '2,151.08'],
    ['06/10', 'WATER UTILITY', '-32.42', '951.08'],
  ]
  data.forEach(([d, t, a, b], i) => {
    out(11 + i, 4, 'TDATE' + i, d + '/2026')
    out(11 + i, 19, 'TDESC' + i, t, 26)
    out(11 + i, 47, 'TAMT' + i, a.padStart(10), 10)
    out(11 + i, 62, 'TBAL' + i, b.padStart(10), 10)
  })
  footer('End of recent activity.', ['ENTER=Find', 'PF3=Exit', 'PF7=Up', 'PF8=Down'])
  return m
}
export const templates: [string, string, () => Screen][] = [
  ['Customer inquiry', 'Look up a customer and display contact details.', inquiry],
  ['Sign on', 'User ID and a hidden password field.', login],
  ['Main menu', 'Numbered menu with a numeric selection.', menu],
  ['Update customer', 'Editable form with grouped address fields.', edit],
  ['Account summary', 'Tabular balances and transaction history.', accounts],
  ['Blank screen', 'Start with an empty 24 × 80 map.', () => blank()],
]
export const starter = (): Project => project('Customer Inquiry', 'CUSTSET', [inquiry()])
export function templateProject(index: number) {
  const [title, , make] = templates[index]
  return project(title, index === 0 ? 'CUSTSET' : index === 5 ? 'MAPSET' : 'APPSET', [make()])
}
