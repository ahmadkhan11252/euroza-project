import fs from "node:fs";
import path from "node:path";
import { User } from "./models/User.js";
import { Lead } from "./models/Lead.js";
import { StaffState } from "./models/StaffState.js";
import { useAccountStore } from "../../lib/accounts.js";
import { useLeadStore } from "../../lib/leads.js";
import { useStaffStore } from "../../lib/staff.js";

const MAX_LEADS = 2000;

function iso(value) {
  if (!value) return "";
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString();
}

function toAccount(doc) {
  if (!doc) return null;
  return {
    email: doc.email,
    firstName: doc.firstName || "",
    lastName: doc.lastName || "",
    phone: doc.phone || "",
    passwordSalt: doc.passwordSalt || "",
    passwordHash: doc.passwordHash,
    verifiedAt: iso(doc.verifiedAt),
    verifyHash: doc.verifyHash || "",
    verifyExpires: iso(doc.verifyExpires),
    resetHash: doc.resetHash || "",
    resetExpires: iso(doc.resetExpires),
    createdAt: iso(doc.createdAt)
  };
}

function dateOrNull(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

const accountStore = {
  async get(email) {
    return toAccount(await User.findOne({ email }));
  },
  async put(account) {
    const verifyHash = account.verifyHash || "";
    const resetHash = account.resetHash || "";
    const existing = await User.findOne({ email: account.email }).select("role");
    const update = {
      $set: {
        name: `${account.firstName || ""} ${account.lastName || ""}`.trim() || account.email,
        firstName: account.firstName || "",
        lastName: account.lastName || "",
        phone: account.phone || "",
        email: account.email,
        passwordSalt: account.passwordSalt || "",
        passwordHash: account.passwordHash,
        verifiedAt: dateOrNull(account.verifiedAt),
        verifyExpires: dateOrNull(account.verifyExpires),
        resetExpires: dateOrNull(account.resetExpires)
      },
      $unset: {},
      $setOnInsert: {
        createdAt: dateOrNull(account.createdAt) || new Date()
      }
    };
    if (verifyHash) update.$set.verifyHash = verifyHash;
    else update.$unset.verifyHash = "";
    if (resetHash) update.$set.resetHash = resetHash;
    else update.$unset.resetHash = "";
    if (!existing || (existing.role !== "admin" && existing.role !== "consultant")) {
      update.$set.role = "applicant";
    }
    await User.findOneAndUpdate(
      { email: account.email },
      update,
      { upsert: true, new: true, setDefaultsOnInsert: true, timestamps: false }
    );
  },
  async remove(email) {
    await User.deleteOne({ email });
  },
  async count() {
    return User.countDocuments({ passwordSalt: { $ne: "" } });
  },
  async verify(tokenHash) {
    const doc = await User.findOne({
      verifyHash: tokenHash,
      verifiedAt: null,
      verifyExpires: { $gt: new Date() }
    });
    if (!doc) return false;
    await User.updateOne(
      { _id: doc._id },
      { $set: { verifiedAt: new Date() }, $unset: { verifyHash: "", verifyExpires: "" } }
    );
    return true;
  },
  async reset(tokenHash, salt, hash) {
    const doc = await User.findOneAndUpdate(
      {
        resetHash: tokenHash,
        verifiedAt: { $ne: null },
        resetExpires: { $gt: new Date() }
      },
      { $set: { passwordSalt: salt, passwordHash: hash }, $unset: { resetHash: "", resetExpires: "" } }
    );
    return Boolean(doc);
  }
};

const leadStore = {
  async save(lead) {
    const count = await Lead.countDocuments();
    if (count >= MAX_LEADS) {
      const error = new Error("full");
      error.code = "FULL";
      throw error;
    }
    await Lead.create(lead);
  },
  async list() {
    const rows = await Lead.find().sort({ createdAt: -1 }).limit(200);
    return rows.map((row) => ({
      id: String(row._id),
      createdAt: iso(row.createdAt),
      kind: row.kind,
      name: row.name,
      email: row.email,
      phone: row.phone || "",
      topic: row.topic || "",
      country: row.country || "",
      roleLabel: row.roleLabel || "",
      message: row.message || ""
    }));
  }
};

const staffStore = {
  async read() {
    const doc = await StaffState.findOne({ key: "office" });
    return doc && doc.data && typeof doc.data === "object" ? doc.data : {};
  },
  async write(data) {
    await StaffState.findOneAndUpdate({ key: "office" }, { data }, { upsert: true });
  }
};

function accountFile() {
  const candidates = [
    path.resolve(process.cwd(), "data", "accounts.json"),
    path.resolve(process.cwd(), "..", "data", "accounts.json")
  ];
  return candidates.find((file) => fs.existsSync(file)) || "";
}

export async function installLandingStores() {
  useAccountStore(accountStore);
  useLeadStore(leadStore);
  useStaffStore(staffStore);
  const file = accountFile();
  if (!file) return;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error("Could not read the existing account file.");
    return;
  }
  const accounts = parsed && parsed.accounts && typeof parsed.accounts === "object" ? parsed.accounts : {};
  let copied = 0;
  for (const account of Object.values(accounts)) {
    if (!account || !account.email) continue;
    const existing = await User.findOne({ email: String(account.email).toLowerCase() }).select("_id");
    if (existing) continue;
    await accountStore.put(account);
    copied += 1;
  }
  if (copied) console.log(`Copied ${copied} landing account${copied === 1 ? "" : "s"} into MongoDB users.`);
}
