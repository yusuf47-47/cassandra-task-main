const { getClient } = require("@/lib/cassandra");

export async function POST(request) {
	try {
		const { col1Name, col2Name, col3Name } = await request.json();

		if (!col1Name || !col2Name || !col3Name) {
			return Response.json(
				{ error: "All three column names are required" },
				{ status: 400 }
			);
		}

		const client = await getClient();

		// Drop table if exists
		await client.execute("DROP TABLE IF EXISTS dynamic_table");

		// Create table with composite primary key
		const createTableQuery = `
      CREATE TABLE IF NOT EXISTS dynamic_table (
        id uuid,
        created_at timestamp,
        ${col1Name} text,
        ${col2Name} text,
        ${col3Name} text,
        PRIMARY KEY ((id), created_at)
      )
    `;

		await client.execute(createTableQuery);

		return Response.json({
			success: true,
			message: "Table created successfully with composite primary key",
			columns: ["id", "created_at", col1Name, col2Name, col3Name]
		});
	} catch (error) {
		console.error("Create table error:", error);
		return Response.json({ error: error.message }, { status: 500 });
	}
}
