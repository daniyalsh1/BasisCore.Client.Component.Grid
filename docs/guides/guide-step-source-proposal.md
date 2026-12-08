# Guide Step Source (Proposal)

This is a proposed JavaScript configuration shape. It is not supported by the current grid runtime. Because `source` is a function, this is not strict JSON and cannot be serialized as-is.

```js
guide: {
  schemaVersion: 2,
  id: 1001,
  lid: 1,
  revision: 1,
  title: "Flight Routes Guide",
  steps: [
    {
      id: "edit-route",
      trigger: "list.row.action.edit",
      title: "Edit route",
      source: context => {
        const item = context.item;
        return item
          ? `Review route ${item.routecode || "-"} before editing.`
          : "Review the selected route before editing.";
      },
      optional: true,
      priority: 10
    }
  ]
}
```

| Field | Purpose |
| --- | --- |
| `id` | Unique identifier for the step. |
| `trigger` | Logical page or grid target to highlight. |
| `title` | Short heading shown for the step. |
| `source` | Returns plain-text guidance, optionally using `context.item` data. |
| `optional` | Skips the step when its trigger is unavailable. |
| `priority` | Controls step order; lower values run first. |

`context.item` is the record associated with a row-level trigger; it may be `null` for page-level triggers.
