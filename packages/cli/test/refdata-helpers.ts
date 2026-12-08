import { crc32, deflateRawSync } from "node:zlib";

/** A ZIP with deflated entries, enough to exercise the reader and to fake publisher downloads. */
export function makeZip(files: Record<string, string>): Uint8Array {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text);
    const packed = deflateRawSync(data);
    const n = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(n.length, 26);
    parts.push(local, n, packed);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc32(data), 16);
    c.writeUInt32LE(packed.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, n);
    offset += 30 + n.length + packed.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, dir, end]));
}

const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** A one-sheet .xlsx with shared strings; `rows[r][c]` is cell (r+1, c+1), `""` leaves it empty. */
export function makeXlsx(rows: string[][]): Uint8Array {
  const strings: string[] = [];
  const sheet = rows
    .map((row, r) => {
      const cells = row
        .map((v, c) => {
          if (v === "") return "";
          strings.push(v);
          return `<c r="${String.fromCharCode(65 + c)}${r + 1}" t="s"><v>${strings.length - 1}</v></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  return makeZip({
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${sheet}</sheetData></worksheet>`,
    "xl/sharedStrings.xml": `<sst>${strings.map((s) => `<si><t>${esc(s)}</t></si>`).join("")}</sst>`,
  });
}

export const UNLOCODE_CSV = [
  ",AD,,.ANDORRA,,,,,,,,",
  ",FR,LEH,Le Havre,Le Havre,76,12345---,AF,1901,,4930N 00006E,",
  ",FR,OLD,Gone,Gone,,--3-----,RL,0307,,,",
  "X,FR,GON,To remove,To remove,,--3-----,RL,0307,,,",
  ',US,NYC,"New York, NY",New York,NY,12345---,AI,2501,,4042N 07400W,',
].join("\n");

export const TERMINALS_CSV = `UNLOCODE,Alternative UNLOCODE,Terminal Code,Terminal Facility Name,Last change,Valid from
FRLEH,,TNMSC,TERMINAL NORD,,2020-01-01
FRLEH,,TPO,TERMINAL  DE   NORMANDIE,2022-05-04,2015-02-05
USNYC,USEWR,APM,APM TERMINALS,,2019-06-30
FRLEH,,,NO CODE,,
`;

export const LINERS_ROWS = [
  ["", "", "", "v20261028"],
  ["Code\n", "Line\n", "Parent"],
  ["CMA", "CMA CGM", ""],
  ["MSC", "Mediterranean  Shipping &", ""],
  ["TOOLONG", "x"],
];

export const IMDG_CSV = `un class,dangerous goods,division,classification
1,"Explosives",1.1,"Mass explosion hazard"
2,"Gases",2.1,"Flamable Gas"
`;
