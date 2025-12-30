# Tailwind Grouped Variants

Improve readability by writing grouped Tailwind variants like:

```
<Button
  className="
    ml-4 bg-blue-500 text-white
    hover:bg-red-400 hover:text-green-100 hover:scale-110
    disabled:opacity-50 disabled:bg-amber-200 disabled:cursor-not-allowed
    active:bg-yellow-400 active:scale-95
    transition-all
  "
>
  Click Me
</Button>
```

This extension expands them into standard Tailwind classes at edit time or on save:

```
hover:bg-red-400 hover:text-green-100 hover:scale-110
disabled:opacity-50 disabled:bg-amber-200 disabled:cursor-not-allowed
active:bg-yellow-400 active:scale-95
```

## Features

- Real-time expansion while typing (`hover:(...)` → `hover:... hover:...`).
- Optional expand-on-save formatter.
- Command: "Tailwind: Expand Grouped Variants (File)".
- Works in JSX/TSX/HTML/Vue/Svelte for `class`/`className` attributes.

## Settings

- `tailwindGroupedVariants.enabled` (default: `true`)
- `tailwindGroupedVariants.expandOnType` (default: `true`)
- `tailwindGroupedVariants.expandOnSave` (default: `false`)
- `tailwindGroupedVariants.attributes` (default: `["class", "className"]`)

## How It Works

It looks for grouped variant syntax inside attribute values and replaces each group
with the expanded tokens. For example `sm:hover:(bg-red-400 text-white)` becomes
`sm:hover:bg-red-400 sm:hover:text-white`. No changes to your Tailwind config or build.

## Selector Cases & Usage Examples

### 1. **Single Pseudo-Class Variants**

Expand single interactive states:

**Before:**

```jsx
<button className="hover:bg-red-400 hover:text-white hover:scale-110">
  Hover me
</button>
```

**After (auto-expanded):**

```jsx
<button className="hover:bg-red-400 hover:text-white hover:scale-110">
  Hover me
</button>
```

**Supported pseudo-classes:**

- `hover:` → Hover state
- `focus:` → Focus state
- `active:` → Active/pressed state
- `disabled:` → Disabled state
- `group-hover:` → Group hover

---

### 2. **Responsive Breakpoint Variants**

Apply styles at specific screen sizes:

**Before:**

```jsx
<div className="sm:text-sm sm:px-2 md:text-base md:px-4 lg:text-lg lg:px-6">
  Responsive text
</div>
```

**After:**

```jsx
<div className="sm:text-sm sm:px-2 md:text-base md:px-4 lg:text-lg lg:px-6">
  Responsive text
</div>
```

**Supported breakpoints:**

- `sm:`, `md:`, `lg:`, `xl:`, `2xl:` (standard Tailwind breakpoints)

---

### 3. **Dark Mode Variants**

Style elements differently in dark mode:

**Before:**

```jsx
<div className="dark:bg-gray-900 dark:text-white">Dark mode content</div>
```

**After:**

```jsx
<div className="dark:bg-gray-900 dark:text-white">Dark mode content</div>
```

---

### 4. **Chained/Nested Variants**

Combine multiple variants together:

**Before:**

```jsx
<button className="sm:hover:bg-blue-500 sm:hover:scale-105 md:dark:active:opacity-50 md:dark:active:scale-95">
  Complex interaction
</button>
```

**After:**

```jsx
<button className="sm:hover:bg-blue-500 sm:hover:scale-105 md:dark:active:opacity-50 md:dark:active:scale-95">
  Complex interaction
</button>
```

**Common chains:**

- `sm:hover:` → Responsive hover
- `md:dark:` → Dark mode on medium screens
- `lg:group-hover:` → Group hover at large screens
- `dark:active:` → Active state in dark mode

---

### 5. **Multiple Groups in One Attribute**

Use multiple grouped variants in a single class string:

**Before:**

```jsx
<input
  className="
    px-4 py-2 border border-gray-300 rounded
    hover:border-blue-400 hover:shadow-md
    focus:ring-2 focus:ring-blue-500 focus:outline-none focus:border-blue-500
    disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100
    dark:bg-gray-800 dark:border-gray-600 dark:text-white
  "
/>
```

**After:**

```jsx
<input
  className="
    px-4 py-2 border border-gray-300 rounded
    hover:border-blue-400 hover:shadow-md
    focus:ring-2 focus:ring-blue-500 focus:outline-none focus:border-blue-500
    disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100
    dark:bg-gray-800 dark:border-gray-600 dark:text-white
  "
/>
```

---

### 6. **HTML class Attribute**

Works in standard HTML too:

**Before:**

```html
<div class="flex items-center hover:bg-blue-100 hover:rounded dark:bg-gray-800">
  HTML Element
</div>
```

**After:**

```html
<div class="flex items-center hover:bg-blue-100 hover:rounded dark:bg-gray-800">
  HTML Element
</div>
```

---

### 7. **Different Quote Types**

Works with all quote styles:

**Single quotes:**

```jsx
className = "hover:bg-red-400 hover:text-white";
// → hover:bg-red-400 hover:text-white
```

**Double quotes:**

```jsx
className = "hover:bg-red-400 hover:text-white";
// → hover:bg-red-400 hover:text-white
```

**Template literals:**

```jsx
className={`hover:(bg-red-400 text-white)`}
// → hover:bg-red-400 hover:text-white
```

---

### 8. **Vue.js :class Binding**

Enable in settings for Vue projects:

**Settings:**

```json
{
  "tailwindGroupedVariants.attributes": ["class", "className", ":class"]
}
```

**Before:**

```vue
<div :class="{ 'hover:bg-red-400 hover:scale-110': isInteractive }">
  Vue Element
</div>
```

**After:**

```vue
<div :class="{ 'hover:bg-red-400 hover:scale-110': isInteractive }">
  Vue Element
</div>
```

---

### 9. **Angular ngClass**

Enable in settings for Angular projects:

**Settings:**

```json
{
  "tailwindGroupedVariants.attributes": ["class", "className", "ngClass"]
}
```

**Before:**

```html
<div [ngClass]="{ 'hover:(bg-red-400 text-white)': isActive }">
  Angular Element
</div>
```

**After:**

```html
<div [ngClass]="{ 'hover:bg-red-400 hover:text-white': isActive }">
  Angular Element
</div>
```

---

### 10. **Custom Tailwind Variants**

Works with any custom variants defined in your Tailwind config:

**Before (with custom `elevated:` variant):**

```jsx
className = "elevated:shadow-lg elevated:scale-105 elevated:translate-y-1";
```

**After:**

```jsx
className = "elevated:shadow-lg elevated:scale-105 elevated:translate-y-1";
```

---

## How to Trigger Expansion

### **Automatic (Real-time)**

Type grouped syntax and finish with `)` or whitespace:

```jsx
className="hover:(bg-red" // ← type here
                      ")  // ← expansion triggers after this
```

### **Manual Command**

1. Open Command Palette: `Cmd+Shift+P` (Mac) / `Ctrl+Shift+P` (Windows)
2. Run: `Tailwind: Expand Grouped Variants (File)`
3. All grouped variants in the file expand instantly

### **Expand on Save** (Optional)

Enable in VS Code settings:

```json
{
  "tailwindGroupedVariants.expandOnSave": true
}
```

Then every time you save, grouped variants automatically expand.

---

## Try It Quickly

1. Install dependencies and build:

```bash
npm install
npm run build
```

2. Press F5 to launch the extension development host.
3. Type grouped variants in a file and watch them expand.

## Notes

- Only the parenthesis syntax is modified; normal Tailwind classes remain unchanged.
- Expansion is idempotent — already expanded classes won't be touched.
- Supported anywhere `class` or `className` attributes appear.
- Fully compatible with Tailwind CSS — no build config changes needed.
