import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readFileSync } from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const { name, type = 'student' } = await request.json();

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // 1. Determine template and filename based on type
    const isMentor = type === 'mentor';
    const templateFileName = isMentor ? 'mentor_template.pdf' : 'certificate_template.pdf';
    const filePrefix = isMentor ? 'Web3_Mentor' : 'Web3_Talents';

    const templatePath = path.join(process.cwd(), 'public', templateFileName);
    const existingPdfBytes = readFileSync(templatePath);
    const pdfDoc = await PDFDocument.load(existingPdfBytes);

    // 2. Setup the font
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    const { width, height } = firstPage.getSize();

    // 3. Measure and stamp the text
    const textSize = 48; 
    const textWidth = font.widthOfTextAtSize(name, textSize);
    
    firstPage.drawText(name, {
      x: width / 2 - textWidth / 2,
      y: height / 2, 
      size: textSize,
      font: font,
      color: rgb(0, 0, 0),
    });

    // 4. Save and send to the browser
    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filePrefix}_${name.replace(/\s+/g, '_')}.pdf"`,
      },
    });

  } catch (error) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}