
const crcTable = new Uint32Array(256);
(() => {
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            if (c & 1) c = 0xedb88320 ^ (c >>> 1);
            else c = c >>> 1;
        }
        crcTable[i] = c;
    }
})();

function crc32(arr: Uint8Array): number {
    let crc = ~0;
    for (let i = 0; i < arr.length; i++) {
        const byte = arr[i];
        crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
    }
    return (~crc) >>> 0;
}

export async function createZip(files: { [key: string]: Uint8Array }): Promise<Blob> {
    const zipParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    const now = new Date();
    const msDosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
    const msDosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;

    const encoder = new TextEncoder();
    const fileNames = Object.keys(files);

    fileNames.forEach(name => {
        const content = files[name];
        const fnBytes = encoder.encode(name);
        const crc = crc32(content);
        const size = content.length;

        // local file header
        const lh = new Uint8Array(30 + fnBytes.length);
        const dv = new DataView(lh.buffer);
        dv.setUint32(0, 0x04034b50, true);
        dv.setUint16(4, 20, true);
        dv.setUint16(6, 0, true);
        dv.setUint16(8, 0, true);
        dv.setUint16(10, msDosTime, true);
        dv.setUint16(12, msDosDate, true);
        dv.setUint32(14, crc, true);
        dv.setUint32(18, size, true);
        dv.setUint32(22, size, true);
        dv.setUint16(26, fnBytes.length, true);
        dv.setUint16(28, 0, true);
        lh.set(fnBytes, 30);
        zipParts.push(lh);
        zipParts.push(content);

        // central directory entry
        const cdir = new Uint8Array(46 + fnBytes.length);
        const dv2 = new DataView(cdir.buffer);
        dv2.setUint32(0, 0x02014b50, true);
        dv2.setUint16(4, 20, true);
        dv2.setUint16(6, 20, true);
        dv2.setUint16(8, 0, true);
        dv2.setUint16(10, 0, true);
        dv2.setUint16(12, msDosTime, true);
        dv2.setUint16(14, msDosDate, true);
        dv2.setUint32(16, crc, true);
        dv2.setUint32(20, size, true);
        dv2.setUint32(24, size, true);
        dv2.setUint16(28, fnBytes.length, true);
        dv2.setUint16(30, 0, true);
        dv2.setUint16(32, 0, true);
        dv2.setUint16(34, 0, true);
        dv2.setUint16(36, 0, true);
        dv2.setUint32(38, 0, true);
        dv2.setUint32(42, offset, true);
        cdir.set(fnBytes, 46);
        centralParts.push(cdir);

        offset += lh.length + content.length;
    });

    const centralStart = offset;
    centralParts.forEach(buf => {
        zipParts.push(buf);
        offset += buf.length;
    });
    const centralSize = offset - centralStart;

    const end = new Uint8Array(22);
    const dvEnd = new DataView(end.buffer);
    dvEnd.setUint32(0, 0x06054b50, true);
    dvEnd.setUint16(4, 0, true);
    dvEnd.setUint16(6, 0, true);
    dvEnd.setUint16(8, fileNames.length, true);
    dvEnd.setUint16(10, fileNames.length, true);
    dvEnd.setUint32(12, centralSize, true);
    dvEnd.setUint32(16, centralStart, true);
    dvEnd.setUint16(20, 0, true);
    zipParts.push(end);

    return new Blob(zipParts, { type: 'application/zip' });
}
