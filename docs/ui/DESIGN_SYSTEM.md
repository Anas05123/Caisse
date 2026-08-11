# Design System

## Design objective

Create a professional Tunisian commercial ERP interface that is:

- desktop-first
- compact
- highly readable
- French-first
- safe for dense daily data entry
- compatible with Electron multi-window behavior

## Core visual identity

Primary palette:

- Primary blue: `#1457A6`
- Primary hover: `#104886`
- Primary active: `#0B3768`
- Light blue: `#EAF3FF`
- Selected row: `#D8EAFE`
- Focus ring: `#5B9FE8`

Neutral palette:

- App background: `#F3F6FA`
- Panel background: `#FFFFFF`
- Secondary panel: `#F8FAFC`
- Border: `#CFD8E3`
- Strong border: `#AEBBC9`
- Main text: `#172033`
- Secondary text: `#5D6978`
- Disabled background: `#E9EDF2`
- Disabled text: `#8A95A3`

Semantic palette:

- Success: `#198754`
- Warning: `#D98600`
- Danger: `#C93636`
- Info: `#1976C9`

## Typography

Preferred stack:

- `Inter`
- `Segoe UI`
- `Arial`
- `sans-serif`

Recommended sizes:

- App title: `20px`
- Dialog title: `17px`
- Section title: `14px`
- Standard text: `13px`
- Grid text: `12.5px` to `13px`
- Helper text: `11px` to `12px`

## Density

Default density:

- compact

Control sizing:

- Input height: `34px` to `40px`
- Toolbar button height: `34px` to `40px`
- Table row height: `34px` to `38px`
- Panel padding: `10px` to `14px`

## Structural rules

### Shell

- One application shell for overview navigation
- Separate document and editor windows can open in Electron, but must still use the same visual system
- Standalone windows must fill the full browser or Electron content area

### Panels

- Use clear borders
- Keep shadows subtle
- Use rounded corners sparingly and consistently
- Avoid giant empty surfaces

### Tables

- Sticky headers
- Right-aligned numbers
- Strong header background
- Clear selected row state
- Warning rows for shortage or blocked state

### Forms

- Labels always visible
- Required fields explicit
- Errors close to the field
- Group related finance and identity information together

## French-first language policy

Primary language:

- French

Allowed mixed content:

- Arabic article names
- technical references and codes

Avoid:

- mixed English/French action labels on the same workflow

## Number and date formatting

- Currency: TND with three decimals
- Numeric columns must use tabular figures
- Dates: `DD/MM/YYYY` display where practical
- Do not visually hide rounding differences

## Component groups to standardize

- App shell
- Side navigation
- Top action bar
- Status bar
- Page header
- Toolbar buttons
- Compact filters
- Dense ERP grid
- Document editor header
- Totals panels
- Entity summary strips
- Lookup dialogs
- Confirmation dialogs
- Inline alerts

## Theme direction

The current app already has multiple themes. Keep support for theme switching, but normalize all themes to the same component system:

- `Ardoise`
- `Sable`
- `Cedre`

Each theme must preserve:

- strong contrast
- readable tab states
- consistent selection colors
- identical spacing system

## Business-safety UI rules

- Never hide stock or financial warnings behind weak contrast
- Never make destructive actions look like primary save actions
- Finalized documents must be visibly read-only
- Permission-sensitive actions must look disabled or unavailable clearly
