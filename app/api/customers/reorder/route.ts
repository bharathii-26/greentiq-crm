import { NextResponse } from "next/server";
import { readFile, writeFile } from "fs/promises";
import path from "path";

const file = path.join(process.cwd(), "data", "customers.json");

export async function PATCH(req: Request) {
  try {
    const { ids } = await req.json();

    if (!Array.isArray(ids)) {
      return NextResponse.json(
        { error: "ids must be an array" },
        { status: 400 }
      );
    }

    const data = JSON.parse(await readFile(file, "utf8"));

    const map = new Map<string, any>(
      data.map((customer: any) => [
        String(customer.id),
        customer,
      ] as [string, any])
    );

    const reordered = ids
      .map((id: string, index: number) => {
        const customer = map.get(String(id));

        if (!customer) {
          return null;
        }

        return {
          ...customer,
          order: index + 1,
        };
      })
      .filter((customer: any) => customer !== null);

    const missing = data
      .filter(
        (customer: any) =>
          !ids.map(String).includes(String(customer.id))
      )
      .map((customer: any, index: number) => ({
        ...customer,
        order: reordered.length + index + 1,
      }));

    const output = [...reordered, ...missing];

    await writeFile(
      file,
      JSON.stringify(output, null, 2),
      "utf8"
    );

    return NextResponse.json(output);
  } catch (error) {
    console.error("Reorder error:", error);

    return NextResponse.json(
      { error: "Failed to reorder customers" },
      { status: 500 }
    );
  }
}