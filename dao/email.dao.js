import { ObjectId } from "mongodb"

let emailsCollection

export default class emailsDAO {
    static async injectDB(conn) {
        if (emailsCollection)
            return
        try {
            emailsCollection = await conn.db(process.env.DATABASE_NAME).collection("emails")
        } catch (e) {
            console.error(`Unable to establish collection handles: ${e}`)
        }
    }

    static async createEmail(data) {
        try {
            return await emailsCollection.insertOne(data)
        } catch (e) {
            throw new Error("Error creating email: " + e)
        }
    }

    static async findEmailByEmailAndCode(email, code) {
        try {
            const result = await emailsCollection.findOne(
                { email: email, verificationCode: code},
            )
            return result._id
        } catch (e) {
            throw new Error("Error Find Email By Email And Code: " + e)
        }
    }

    static async deleteEmailsByEmail(email) {
        try {
            return await emailsCollection.deleteMany({ email: email})
        } catch (e) {
            throw new Error("Error Delete Emails By Email: " + e)
        }
    }
}