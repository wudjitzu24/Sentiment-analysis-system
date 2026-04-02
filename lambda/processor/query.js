const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, QueryCommand } = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient();
const docClient = DynamoDBDocumentClient.from(client);

exports.handler = async (event) => {
    const userId = event.pathParameters.userId;
    console.log(`Pobieranie danych dla użytkownika: ${userId}`);

    try {
        const result = await docClient.send(new QueryCommand({
            TableName: process.env.TABLE_NAME,
            KeyConditionExpression: "userId = :u",
            ExpressionAttributeValues: { ":u": userId }
        }));

        return {
            statusCode: 200,
            headers: { 
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*" // Ważne, jeśli będziesz chciał to podpiąć pod stronę WWW
            },
            body: JSON.stringify(result.Items)
        };
    } catch (err) {
        console.error(err);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: "Błąd bazy danych", details: err.message })
        };
    }
};