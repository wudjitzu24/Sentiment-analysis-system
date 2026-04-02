const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");

const ddbDocClient = DynamoDBDocumentClient.from(new DynamoDBClient());

exports.handler = async (event) => {
    console.log("Start przetwarzania symulowanego (MOCK MODE)...");

    for (const record of event.Records) {
        try {
            const data = JSON.parse(record.body);
            
            // SYMULACJA AI: Jeśli tekst jest długi, udajemy że jest pozytywny
            const mockSentiment = (data.text && data.text.length > 15) ? "POSITIVE" : "NEUTRAL";
            
            console.log(`SYMULACJA: [${data.text}] -> ${mockSentiment}`);

            // ZAPIS DO DYNAMODB
            const item = {
                userId: String(data.userId || "test_user_" + Date.now()),
                timestamp: Number(data.timestamp || Date.now()),
                text: String(data.text || "brak tekstu"),
                sentiment: mockSentiment,
                status: "MOCKED" // Flaga testowa
            };

            await ddbDocClient.send(new PutCommand({
                TableName: process.env.TABLE_NAME,
                Item: item
            }));

            console.log("SUKCES: Zapisano rekord do DynamoDB!");

        } catch (err) {
            console.error("BŁĄD W PĘTLI:", err);
        }
    }
};