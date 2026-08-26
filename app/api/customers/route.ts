import { NextResponse } from "next/server";
import { readFile, writeFile } from "fs/promises";
import path from "path";

const file = path.join(process.cwd(), "data", "customers.json");

export async function GET() {
  try {
    const data = JSON.parse(await readFile(file, "utf8"));

    return NextResponse.json(data);
  } catch (error) {
    console.error("Get customers error:", error);

    return NextResponse.json(
      { error: "Failed to load customers" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const customer = await req.json();

    const data = JSON.parse(await readFile(file, "utf8"));

    const newCustomer = {
      id: Date.now().toString(),
      ...customer,
      order: data.length + 1,
    };

    data.push(newCustomer);

    await writeFile(
      file,
      JSON.stringify(data, null, 2),
      "utf8"
    );

    return NextResponse.json(newCustomer, { status: 201 });
  } catch (error) {
    console.error("Add customer error:", error);

    return NextResponse.json(
      { error: "Failed to add customer" },
      { status: 500 }
    );
  }
}