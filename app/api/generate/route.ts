import { NextResponse } from 'next/server';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import fs from 'fs';
import path from 'path';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, salaryData, ...formData } = body;

    // --- 1. PREPARE TEMPLATE DATA ---
    const fullTitledName = `${formData.name_prf} ${formData.name}`;
    let fullFatherName = formData.father_name || '';
    if (formData.father_name_prf && formData.father_name) {
        fullFatherName = `${formData.father_name_prf} ${formData.father_name}`;
    }

    const dataToRender = { 
        ...formData, 
        ...(salaryData || {}),
        name_prf: fullTitledName,
        father_name_prf: fullFatherName,
        ctc: salaryData ? salaryData.total_year : formData.ctc 
    };

    // --- 2. GENERATION HELPERS ---
    const generateDocBuffer = (templateName: string, data: any) => {
        const templatePath = path.resolve('./public/templates', templateName);
        if (!fs.existsSync(templatePath)) throw new Error(`Template not found: ${templateName}`);
        const content = fs.readFileSync(templatePath, 'binary');
        const zip = new PizZip(content);
        const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
        doc.render(data);
        return doc.getZip().generate({ type: "nodebuffer", compression: "DEFLATE" });
    };

    const saveFile = (buffer: Buffer, suffix: string) => {
        const safeName = formData.name.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `${safeName}_${suffix}_${Date.now()}.docx`;
        const outputDir = path.resolve('./public/generated');
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        fs.writeFileSync(path.join(outputDir, fileName), buffer);
        return `/generated/${fileName}`;
    };

    // --- 3. GENERATE FILES ---
    let pathOffer = null;
    let pathLoi = null;
    let pathRelieving = null; // Uses 'file_path' in documents table

    if (type === 'Offer Package') {
        const offerBuffer = generateDocBuffer('Appointment_Letter.docx', dataToRender);
        const loiBuffer = generateDocBuffer('Letter_of_intent.docx', dataToRender);
        pathOffer = saveFile(offerBuffer, 'Appointment_Letter');
        pathLoi = saveFile(loiBuffer, 'Letter_of_Intent');
    } else if (type === 'Relieving Letter') {
        const relBuffer = generateDocBuffer('Relieving_Letter.docx', dataToRender);
        pathRelieving = saveFile(relBuffer, 'Relieving_Letter');
    }

    // --- 4. DATABASE OPERATIONS ---
    
    // Format Date for MySQL (YYYY-MM-DD)
    let mysqlDate = formData.date;
    if (formData.date && formData.date.includes('/')) {
        const [day, month, year] = formData.date.split('/');
        mysqlDate = `${year}-${month}-${day}`;
    }

    const jsonData = JSON.stringify(body);

    // Check if record exists
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM documents WHERE ref_no = ?', [formData.ref_no]);
    
    if (rows.length > 0) {
        // === UPDATE EXISTING ===
        const existingDoc = rows[0];
        
        // Prepare History Data
        // Map current 'file_path' (generic) to relieving if type matches, else it was legacy offer
        const isRelieving = existingDoc.document_type === 'Relieving Letter';
        const histOffer = !isRelieving ? (existingDoc.file_path_offer || existingDoc.file_path) : null;
        const histLoi = !isRelieving ? existingDoc.file_path_loi : null;
        const histRelieving = isRelieving ? (existingDoc.file_path_relieving || existingDoc.file_path) : null;

        let historyFormData = existingDoc.form_data;
        if (typeof historyFormData === 'object') historyFormData = JSON.stringify(historyFormData);

        // A. Insert into History
        await pool.query(
            `INSERT INTO document_history (document_id, version, file_path_offer, file_path_loi, file_path_relieving, form_data)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [existingDoc.id, existingDoc.version, histOffer, histLoi, histRelieving, historyFormData]
        );

        // B. Update Document
        // Note: For Relieving letters, we store the path in 'file_path' column
        await pool.query(
            `UPDATE documents SET 
                candidate_name = ?, location = ?, document_date = ?, document_type = ?,
                file_path_offer = ?, file_path_loi = ?, file_path = ?, 
                version = version + 1, form_data = ?, updated_at = NOW()
             WHERE id = ?`,
            [
                formData.name, formData.location, mysqlDate, type,
                pathOffer, pathLoi, pathRelieving, // pathRelieving goes to 'file_path'
                jsonData, existingDoc.id
            ]
        );

    } else {
        // === INSERT NEW ===
        await pool.query(
            `INSERT INTO documents (ref_no, document_type, candidate_name, location, document_date, file_path_offer, file_path_loi, file_path, version, form_data) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
            [
                formData.ref_no, type, formData.name, formData.location, mysqlDate, 
                pathOffer, pathLoi, pathRelieving, jsonData
            ]
        );
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}