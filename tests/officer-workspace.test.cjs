const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");

function workspace(historyResponse = []) {
  const states = [
    "Issue challan",
    undefined,
    [
      {
        id: "1",
        code: "SPD",
        name: "Speeding",
        description: "Excess speed",
        amount: "500",
      },
      {
        id: "2",
        code: "HL",
        name: "No helmet",
        description: "Helmet required",
        amount: "200",
      },
    ],
    [],
    undefined,
    "",
    [],
    "",
    undefined,
    undefined,
    "",
    "",
    [],
    false,
    false,
    "",
  ];
  let cursor = 0;
  const calls = [];
  const exports = {};
  const source = ts.transpileModule(
    fs.readFileSync("src/features/officer/officer-workspace.tsx", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  vm.runInNewContext(source, {
    exports,
    require(name) {
      if (name === "react")
        return {
          ...React,
          useEffect() {},
          useMemo: (fn) => fn(),
          useState(initial) {
            const index = cursor++;
            if (!(index in states)) states[index] = initial;
            return [
              states[index],
              (value) => {
                states[index] =
                  typeof value === "function" ? value(states[index]) : value;
              },
            ];
          },
        };
      if (name === "next/navigation")
        return { useRouter: () => ({ replace() {} }) };
      if (name === "@/components/alert-provider")
        return { useAlert: () => ({ showAlert() {} }) };
      if (name === "@/lib/api")
        return {
          ApiError: Error,
          api: async (...args) => {
            calls.push(args);
            if (args[0].endsWith("/history")) {
              if (historyResponse instanceof Error) throw historyResponse;
              return historyResponse;
            }
            return {
              id: "vehicle-1",
              registration: "KA01AB1234",
              make: "Test",
              model: "Car",
              pendingChallans: 0,
              documents: [],
            };
          },
        };
      if (name === "./officer-document-preview")
        return { OfficerDocumentPreview: "div" };
      if (name.startsWith("@/") || name === "next/link")
        return { default: "a", MetricCard: "div" };
      return require(name);
    },
  });
  function render() {
    cursor = 0;
    const nodes = [];
    function walk(node) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      nodes.push(node);
      if (typeof node.type === "function") walk(node.type(node.props));
      else walk(node.props?.children);
    }
    walk(exports.OfficerWorkspace());
    return nodes;
  }
  return { states, calls, render };
}

test("issue challan searches for a vehicle without changing sections", async () => {
  const app = workspace();
  let nodes = app.render();
  nodes
    .find((n) => n.props?.id === "registration")
    .props.onChange({ target: { value: "ka01ab1234" } });
  nodes = app.render();
  await nodes
    .find((n) => n.type === "form")
    .props.onSubmit({ preventDefault() {} });
  assert.match(app.calls[0][0], /registration=KA01AB1234/);
  assert.equal(app.states[0], "Issue challan");
  assert.equal(app.states[4].id, "vehicle-1");
  assert.ok(
    app.render().every((n) => n.props?.children !== "Document verification"),
  );
});

test("violation search filters by code and preserves selected violations", () => {
  const app = workspace();
  app.states[6] = ["2"];
  app
    .render()
    .find((n) => n.props?.id === "violation-search")
    .props.onChange({ target: { value: "spd" } });
  const nodes = app.render();
  assert.equal(nodes.filter((n) => n.props?.type === "checkbox").length, 1);
  assert.ok(
    nodes.some((n) => n.type === "strong" && n.props.children === "Speeding"),
  );
  assert.deepEqual(app.states[6], ["2"]);
  nodes.find((n) => n.props?.type === "checkbox").props.onChange();
  assert.deepEqual([...app.states[6]], ["2", "1"]);
});

test("evidence filename opens preview without submitting the challan", () => {
  const app = workspace();
  const file = { name: "photo.png", type: "image/png", data: "AA==" };
  app.states[12] = [file];
  const preview = app
    .render()
    .find((n) => n.props?.["aria-label"] === "Preview photo.png");
  assert.equal(preview.props.type, "button");
  preview.props.onClick();
  assert.equal(app.states[8], file);
  assert.equal(app.calls.length, 0);
});

test("issued records combine normalized search, inclusive India dates and payment filters", () => {
  const app = workspace();
  app.states[0] = "Issued challans";
  app.states[3] = [
    {
      id: "a",
      number: "CHL-001",
      registration: "KA 01 AB 1234",
      violations: ["Speeding"],
      issuedAt: "2026-12-01T20:00:00Z",
      paymentStatus: "paid",
      total: "500",
    },
    {
      id: "b",
      number: "CHL-002",
      registration: "KA01AB1234",
      violations: ["Helmet"],
      issuedAt: "2026-12-01T10:00:00Z",
      paymentStatus: "unpaid",
      total: "200",
    },
  ];
  let nodes = app.render();
  nodes
    .find((n) => n.props?.placeholder === "Vehicle or challan number")
    .props.onChange({ target: { value: "ka-01-ab-1234" } });
  nodes = app.render();
  const dates = nodes.filter((n) => n.props?.type === "date");
  dates[0].props.onChange({ target: { value: "2026-12-02" } });
  dates[1].props.onChange({ target: { value: "2026-12-02" } });
  nodes
    .find((n) => n.type === "select")
    .props.onChange({ target: { value: "paid" } });
  nodes = app.render();
  assert.equal(
    nodes.filter((n) => n.type === "tbody")[0].props.children.length,
    1,
  );
  nodes
    .find((n) => n.props?.placeholder === "Vehicle or challan number")
    .props.onChange({ target: { value: "CHL-002" } });
  assert.ok(
    app
      .render()
      .some(
        (n) =>
          n.props?.children === "No records match your search and filters.",
      ),
  );
  app
    .render()
    .find((n) => n.props?.children === "Clear filters")
    .props.onClick();
  assert.equal(
    app.render().find((n) => n.type === "tbody").props.children.length,
    2,
  );
});

test("vehicle history loads on demand and shows each violation", async () => {
  const entry = {
    id: "v1",
    name: "Speeding",
    code: "SPD",
    description: "Excess speed",
    issuedAt: "2026-12-01T10:00:00Z",
    location: "MG Road",
    number: "CHL-001",
    paymentStatus: "paid",
    amount: "500",
  };
  const app = workspace([entry]);
  app.states[0] = "Vehicle details";
  app.states[4] = {
    id: "vehicle-1",
    registration: "KA01AB1234",
    documents: [],
  };
  assert.equal(app.calls.length, 0);
  await app
    .render()
    .find((n) => n.props?.children === "See violation history")
    .props.onClick();
  await new Promise(setImmediate);
  const nodes = app.render();
  assert.equal(app.calls[0][0], "/officer/vehicles/vehicle-1/history");
  assert.ok(nodes.some((n) => n.props?.children === "MG Road"));
  assert.ok(nodes.some((n) => n.props?.children === "Paid"));
});

test("vehicle history supports failure retry and empty records", async () => {
  for (const response of [[], new Error("History unavailable")]) {
    const app = workspace(response);
    app.states[0] = "Vehicle details";
    app.states[4] = {
      id: "vehicle-1",
      registration: "KA01AB1234",
      documents: [],
    };
    await app
      .render()
      .find((n) => n.props?.children === "See violation history")
      .props.onClick();
    await new Promise(setImmediate);
    assert.ok(
      app
        .render()
        .some(
          (n) =>
            n.props?.children ===
            (response instanceof Error
              ? "Retry history"
              : "No past violations were found for this vehicle."),
        ),
    );
  }
});
