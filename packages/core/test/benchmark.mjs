import assert from "node:assert/strict";
import { getHeapStatistics } from "node:v8";
import { decodeWire, encodeWire } from "../dist/index.js";

const profile = process.argv[2] || "xplatform-xml-5000";
const columns = ["sequence", "vehicle", "location", "message", "token"].map((id, index) =>
  ({ id, index, type: index === 0 ? "INT" : "STRING" }));

function measure(name, count, run) {
  const times = [];
  const allocations = [];
  for (let sample = -4; sample < 11; sample++) {
    const before = getHeapStatistics().total_allocated_bytes;
    const start = performance.now();
    for (let i = 0; i < count; i++) run();
    const ns = (performance.now() - start) * 1e6 / count;
    const bytes = (getHeapStatistics().total_allocated_bytes - before) / count;
    if (sample >= 0) {
      times.push(ns);
      allocations.push(bytes);
    }
  }
  const median = values => Math.round(values.sort((a, b) => a - b)[5]);
  console.log(name, median(times), "ns/op", median(allocations), "V8 B/op");
}

for (const size of [1, 1000]) {
  const rows = Array.from({ length: size }, (_, i) => {
    const fields = [String(i), "12가3456", "서울", "a & b", "a".repeat(128)];
    const values = {};
    for (let j = 0; j < columns.length; j++) values[columns[j].id] = { state: "value", lexical: fields[j] };
    return { type: "N", orgRow: null, values };
  });
  const value = { parameters: [], datasets: [{ id: "res", columns, constColumns: [], rows }] };
  const encode = () => encodeWire(value, profile);
  const wire = encode();
  const decode = () => decodeWire(wire, profile);
  assert.deepEqual(decode().datasets[0].rows, rows);
  assert.deepEqual(encodeWire(decode(), profile), wire);
  measure("encode/" + size, size === 1 ? 5000 : 10, encode);
  measure("decode/" + size, size === 1 ? 5000 : 10, decode);
}
