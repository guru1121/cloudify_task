import dotenv from "dotenv";
import axios from "axios";
import type { PipedrivePerson } from "./types/pipedrive";
import inputData from "./mappings/inputData.json";
import mappings from "./mappings/mappings.json";

// Load environment variables from .env file
dotenv.config();

// Get API key and company companyDomain from environment variables
const apiKey = process.env.PIPEDRIVE_API_KEY;
const companyDomain = process.env.PIPEDRIVE_COMPANY_DOMAIN;

const BASE_URL = `https://${companyDomain}.pipedrive.com/api/v1`;

// Write your code here
const syncPdPerson = async (): Promise<PipedrivePerson> => {
  try {
     if (!apiKey || !companyDomain) throw new Error("Missing .env variables");

    const payload: any = {};

    mappings.forEach((m) => {
      const val = m.inputKey.split(".").reduce((o: any, k: string) => o?.[k], inputData);
      if (val !== undefined) payload[m.pipedriveKey] = val;
    });

    const nameMap = mappings.find((m) => m.pipedriveKey === "name");
    if (!nameMap) throw new Error("Missing name mapping");

    const nameVal = nameMap.inputKey.split(".")
      .reduce((o: any, k: string) => o?.[k], inputData);

    if (!nameVal) throw new Error("Name missing");

    const srchRes = await axios.get(`${BASE_URL}/persons/search`, {
      params: {
        api_token: apiKey,
        term: nameVal,
        fields: "name",
        exact_match: true
      }
    });

    const found = srchRes.data?.data?.items?.[0]?.item || null;

    if (found) {
      const updRes = await axios.put(
        `${BASE_URL}/persons/${found.id}`,
        payload,
        { params: { api_token: apiKey } }
      );

      return updRes.data.data;
    }

    const crtRes = await axios.post(
      `${BASE_URL}/persons`,
      payload,
      { params: { api_token: apiKey } }
    );

    return crtRes.data.data;
  } catch (err: any) {
    console.error("Sync Error:", err.message);
    throw err;
  }
};

syncPdPerson().then((p) => console.log("Synced Person:", p));
