const { getClient } = require("@/lib/cassandra");
const cassandra = require("cassandra-driver");

export async function POST(request) {
	try {
		const { id, created_at, columnToUpdate, newValue } = await request.json();

		if (!id || !created_at || !columnToUpdate || newValue === "") {
			return Response.json(
				{ error: "All fields are required" },
				{ status: 400 }
			);
		}

		const client = await getClient();

		const uuid = cassandra.types.Uuid.fromString(id);
		const timestamp = new Date(created_at);

		// First, check if the row exists
		const selectQuery = "SELECT id, created_at FROM dynamic_table WHERE id = ?";
		const selectResult = await client.execute(selectQuery, [uuid], {
			prepare: true
		});

		// Find the row with matching timestamp
		const matchingRow = selectResult.rows.find(
			(row) => Math.abs(row.created_at.getTime() - timestamp.getTime()) < 1000
		);

		if (!matchingRow) {
			return Response.json(
				{ error: "Row not found. Cannot update non-existent row." },
				{ status: 404 }
			);
		}

		// Convert timestamp to milliseconds (Long) for Cassandra
		const timestampLong = matchingRow.created_at.getTime();

		// Build the update query with quoted column name
		const updateQuery = `UPDATE dynamic_table SET "${columnToUpdate}" = ? WHERE id = ? AND created_at = ?`;

		await client.execute(updateQuery, [newValue, uuid, timestampLong], {
			prepare: true,
			consistency: cassandra.types.consistencies.all
		});

		return Response.json({
			success: true,
			message: "Row updated successfully"
		});
	} catch (error) {
		console.error("Update error:", error);
		return Response.json({ error: error.message }, { status: 500 });
	}
}
