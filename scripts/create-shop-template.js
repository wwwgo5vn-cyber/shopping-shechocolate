var fs = require("fs");
var path = require("path");
var ExcelJS = require("exceljs");
var limits = require("./limits");

var root = path.join(__dirname, "..");
var force = process.argv.indexOf("--force") !== -1;
var args = process.argv.slice(2).filter(function (arg) { return arg !== "--force"; });

function valueAfter(flag) {
  var index = args.indexOf(flag);
  if (index === -1) return "";
  var parts = [];
  for (var cursor = index + 1; cursor < args.length; cursor += 1) {
    if (args[cursor].indexOf("--") === 0) break;
    parts.push(args[cursor]);
  }
  return parts.join(" ");
}

var shopId = valueAfter("--id") || args.filter(function (arg, index) {
  return arg.indexOf("--") !== 0 && (index === 0 || args[index - 1].indexOf("--") !== 0);
})[0] || "";
var shopName = valueAfter("--name");
var shopArea = valueAfter("--area");

function chars(value) {
  return limits.chars(value);
}

function headerRow(sheet, labels) {
  var row = sheet.addRow(labels);
  row.font = { bold: true, color: { argb: "FFFFFFFF" }, name: "Calibri" };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3C2415" } };
  row.alignment = { vertical: "middle", wrapText: true };
  row.height = 22;
}

function noteRow(sheet, values) {
  var row = sheet.addRow(values);
  row.font = { italic: true, color: { argb: "FF6D6D6D" }, name: "Calibri" };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF4F1E6" } };
  row.alignment = { vertical: "top", wrapText: true };
  row.height = 64;
}

function cellString(value) {
  if (value == null) return "";
  if (typeof value === "object" && value.text) return String(value.text).trim();
  return String(value).trim();
}

function storeSeed() {
  var mark = shopName.split(/\s+/).map(function (part) { return part.charAt(0); }).join("")
    .replace(/đ/gi, "D").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toUpperCase().slice(0, limits.LIMITS.store.mark) || "SHOP";
  var address = shopName + ", " + shopArea;
  var maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(shopName + " " + shopArea);
  return {
    name: shopName,
    mark: mark,
    kind: "Cửa hàng",
    area: shopArea,
    anh: "",
    gioi_thieu: "",
    address: address,
    maps: maps,
    vi_do: "",
    kinh_do: ""
  };
}

async function addMartRow() {
  var martsPath = path.join(root, "data", "marts.xlsx");
  if (!fs.existsSync(martsPath)) {
    console.log("Chưa có data/marts.xlsx. Thêm cửa hàng này vào danh sách sau khi chạy npm run marts-template.");
    return;
  }
  var workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(martsPath);
  var sheet = workbook.getWorksheet("Danh sách");
  if (!sheet) {
    console.log("data/marts.xlsx thiếu sheet Danh sách.");
    return;
  }
  var header = {};
  sheet.getRow(1).eachCell(function (cell, columnNumber) {
    header[cellString(cell.value)] = columnNumber;
  });
  var idColumn = header["Mã"];
  var exists = false;
  if (idColumn) {
    sheet.eachRow(function (row, rowNumber) {
      if (rowNumber > 1 && cellString(row.getCell(idColumn).value) === shopId) exists = true;
    });
  }
  if (exists) {
    console.log("data/marts.xlsx đã có mã " + shopId + ".");
    return;
  }
  var values = {
    "Mã": shopId,
    "Tên": shopName,
    "Khu vực": shopArea,
    "Mô tả": "Trang giới thiệu mặt hàng và link Google Maps.",
    "Ảnh": "",
    "Danh mục": "snacks",
    "Có gian hàng": "có",
    "Google Maps": storeSeed().maps,
    "Vĩ độ": "",
    "Kinh độ": "",
    "File dữ liệu gian hàng": "stores/" + shopId + "/generated-store.js",
    "File catalog": "stores/" + shopId + "/catalog.js"
  };
  var row = sheet.addRow([]);
  Object.keys(values).forEach(function (label) {
    if (header[label]) row.getCell(header[label]).value = values[label];
  });
  await workbook.xlsx.writeFile(martsPath);
  console.log("Đã thêm " + shopId + " vào data/marts.xlsx. Chạy npm run marts để hiện trên trang danh sách.");
}

async function main() {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(shopId)) {
    throw new Error("Thiếu mã hợp lệ. Ví dụ: npm run shop-template -- dong-market --name Đông Market --area Đà Nẵng");
  }
  if (!shopName || chars(shopName) > limits.LIMITS.store.name) {
    throw new Error("Tên cửa hàng là bắt buộc, tối đa " + limits.LIMITS.store.name + " ký tự.");
  }
  if (!shopArea || chars(shopArea) > limits.LIMITS.store.area) {
    throw new Error("Khu vực là bắt buộc, tối đa " + limits.LIMITS.store.area + " ký tự.");
  }
  var xlsxPath = path.join(root, "data", "shops", shopId + ".xlsx");
  if (fs.existsSync(xlsxPath) && !force) {
    throw new Error("Đã có data/shops/" + shopId + ".xlsx. Không ghi đè.");
  }
  fs.mkdirSync(path.dirname(xlsxPath), { recursive: true });

  var content = storeSeed();
  var workbook = new ExcelJS.Workbook();
  workbook.creator = "Visit Da Nang shop";

  var guide = workbook.addWorksheet("Hướng dẫn");
  guide.columns = [{ width: 28 }, { width: 110 }];
  [
    ["Mục", "Cách làm"],
    ["File này dùng để", "Dựng trang giới thiệu " + shopName + ". Trang hiện tên, địa chỉ, mặt hàng và link Google Maps. Không có giỏ hàng."],
    ["Sau khi sửa", "Trong thư mục source, chạy: npm run shop -- " + shopId],
    ["Trang", "Mở /" + shopId + "/ sau khi đã có dòng này trong data/marts.xlsx và đã chạy npm run marts."],
    ["Ảnh đại diện", "Sửa mã anh ở sheet Cửa hàng. Chỉ ghi tên file trong thư mục images, ví dụ vigift.jpg. Để trống nếu chưa có ảnh cửa hàng. Cùng tên file này cũng điền vào cột Ảnh của data/marts.xlsx."],
    ["Giới thiệu", "Sửa mã gioi_thieu ở sheet Cửa hàng. Đây là đoạn giới thiệu cửa hàng. Xuống dòng trong ô để tách đoạn. Để trống nếu chưa viết."],
    ["Địa chỉ", "Sửa mã address ở sheet Cửa hàng. Đây là địa chỉ hiện trên trang."],
    ["Google Maps", "Dán link https vào mã maps. Link mở đúng cửa hàng, không gắn vị trí của khách."],
    ["Tọa độ", "Vĩ độ và kinh độ là ghim của cửa hàng. Chuột phải vào ghim Google Maps rồi chép hai số. Để trống nếu chưa có."],
    ["Sản phẩm", "Mỗi dòng là một món trên trang giới thiệu. Chỉ hiện tên, mô tả ngắn và ảnh. Không ghi giá. Ảnh để trong thư mục images, cột Ảnh chỉ ghi tên file."],
    ["Dòng GHI_CHU", "Dòng có mã GHI_CHU chỉ là ghi chú. Generator bỏ qua. Không xóa dòng này."]
  ].forEach(function (pair, index) {
    var row = guide.addRow(pair);
    row.alignment = { vertical: "top", wrapText: true };
    if (index === 0) {
      row.font = { bold: true, color: { argb: "FFFFFFFF" } };
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF3C2415" } };
    }
  });

  var store = workbook.addWorksheet("Cửa hàng");
  store.columns = [{ width: 28 }, { width: 78 }, { width: 56 }];
  headerRow(store, ["Mã", "Nội dung", "Giới hạn"]);
  noteRow(store, ["GHI_CHU", "Dòng này không phải dữ liệu.", "Generator bỏ qua mã GHI_CHU."]);
  limits.INTRO_STORE_FIELDS.forEach(function (field) {
    var max = Object.prototype.hasOwnProperty.call(limits.LIMITS.store, field[0]) ? limits.LIMITS.store[field[0]] : 300;
    var note = "Tối đa " + max + " ký tự. " + field[1] + ".";
    if (field[0] === "anh") note = "Tên file ảnh cửa hàng trong thư mục images. Ví dụ vigift.jpg. Để trống nếu chưa có. Không ghi đường dẫn.";
    if (field[0] === "gioi_thieu") note = "Đoạn giới thiệu trên trang. Xuống dòng trong ô để tách đoạn. Để trống nếu chưa viết. Tối đa " + limits.LIMITS.store.gioi_thieu + " ký tự.";
    if (field[0] === "address") note = "Bắt buộc. Địa chỉ khách đọc trên trang. Tối đa " + limits.LIMITS.store.address + " ký tự.";
    if (field[0] === "maps") note = "Link https dẫn tới đúng cửa hàng. Để trống nếu chưa có. Tối đa " + limits.LIMITS.store.maps + " ký tự.";
    if (field[0] === "vi_do" || field[0] === "kinh_do") note = "Số thập phân, đi cùng nhau. Để trống nếu link Google Maps đã có tọa độ.";
    store.addRow([field[0], content[field[0]], note]);
  });
  store.views = [{ state: "frozen", ySplit: 2 }];

  var categories = workbook.addWorksheet("Danh mục");
  categories.columns = [{ width: 18 }, { width: 28 }, { width: 14 }, { width: 56 }];
  headerRow(categories, ["Mã", "Tên hiển thị", "Thứ tự", "Giới hạn"]);
  noteRow(categories, ["GHI_CHU", "Tên nhóm mặt hàng trên trang giới thiệu.", "Số nguyên, nhỏ hiện trước.", "Mã: chữ thường, số, gạch ngang."]);
  categories.addRow(["hang", "Hàng bán", 1, "Đổi mã và tên này theo cửa hàng."]);
  categories.views = [{ state: "frozen", ySplit: 2 }];

  var products = workbook.addWorksheet("Sản phẩm");
  products.columns = limits.INTRO_PRODUCT_COLUMNS.map(function () { return { width: 36 }; });
  headerRow(products, limits.INTRO_PRODUCT_COLUMNS.map(function (column) { return column[1]; }));
  noteRow(products, ["GHI_CHU"].concat(limits.INTRO_PRODUCT_COLUMNS.slice(1).map(function (column) { return column[2]; })));
  var sample = {
    ma: "san-pham-mau",
    ten: "Sản phẩm mẫu",
    mo_ta_ngan: "Dòng này để thử trang giới thiệu. Xóa khi nạp món thật.",
    danh_muc: "hang",
    anh: ""
  };
  products.addRow(limits.INTRO_PRODUCT_COLUMNS.map(function (column) { return sample[column[0]]; }));
  products.views = [{ state: "frozen", ySplit: 2 }];

  await workbook.xlsx.writeFile(xlsxPath);
  console.log("Đã ghi data/shops/" + shopId + ".xlsx");
  try {
    await addMartRow();
  } catch (error) {
    if (error && error.code === "EBUSY") {
      console.log("data/marts.xlsx đang mở. Đóng Excel rồi thêm dòng " + shopId + " bằng tay, hoặc chạy lại lệnh này sau khi đóng file.");
    } else {
      throw error;
    }
  }
}

main().catch(function (error) {
  console.error(error.message || error);
  process.exit(1);
});
