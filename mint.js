import dotenv from "dotenv";
import fs from "fs";
dotenv.config();

const CSV_FILE = "members.csv";

function getNextNo() {
  if (!fs.existsSync(CSV_FILE)) return 1;
  const lines = fs.readFileSync(CSV_FILE, "utf8").trim().split("\n");
  return lines.length; // ヘッダー行を含むので行数＝次の番号
}

function appendCsv(no, email, nftId) {
  const isNew = !fs.existsSync(CSV_FILE);
  const date = new Date().toLocaleDateString("ja-JP");
  if (isNew) fs.writeFileSync(CSV_FILE, "No.,送付日,メールアドレス,NFT ID\n");
  fs.appendFileSync(CSV_FILE, `${no},${date},${email},${nftId}\n`);
}

const { CROSSMINT_API_KEY, COLLECTION_ID, IMAGE_URL } = process.env;

const email = process.argv[2];

if (!email) {
  console.error("使い方: node mint.js <メールアドレス>");
  console.error("例:     node mint.js follower@gmail.com");
  process.exit(1);
}

const missingVars = ["CROSSMINT_API_KEY", "COLLECTION_ID", "IMAGE_URL"].filter(
  (key) => !process.env[key] || process.env[key].startsWith("YOUR") || process.env[key].includes("ここに貼る")
);

if (missingVars.length > 0) {
  console.error("❌ .env ファイルに以下の値が設定されていません:", missingVars.join(", "));
  process.exit(1);
}

const no = getNextNo();
const joinDate = new Date().toLocaleDateString("ja-JP");

console.log(`📝 NFT送付中... → ${email} (No.${no})`);

const response = await fetch(
  `https://www.crossmint.com/api/2022-06-09/collections/${COLLECTION_ID}/nfts`,
  {
    method: "POST",
    headers: {
      "X-API-KEY": CROSSMINT_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      recipient: `email:${email}:polygon`,
      metadata: {
        name: "Gold Member Card",
        description: "BUSIT I.S 初期メンバー限定ゴールド会員証",
        image: IMAGE_URL,
        attributes: [
          { trait_type: "Member No.", value: String(no) },
          { trait_type: "Join Date", value: joinDate },
          { trait_type: "Tier", value: "Gold" },
        ],
      },
    }),
  }
);

const data = await response.json();

if (!response.ok) {
  console.error("❌ エラーが発生しました:", JSON.stringify(data, null, 2));
  process.exit(1);
}

const nftId = data.id ?? "-";
appendCsv(no, email, nftId);

console.log("✅ NFT送付完了!");
console.log("   メンバーNo.: ", no);
console.log("   受取メール:  ", email);
console.log("   NFT ID:     ", nftId);
console.log("   📋 members.csv に記録しました");
