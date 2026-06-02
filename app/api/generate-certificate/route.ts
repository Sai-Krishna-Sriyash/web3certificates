import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readFileSync } from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const { name } = await request.json();

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // 1. Load your blank template from the public folder
    const templatePath = path.join(process.cwd(), 'public', 'certificate_template.pdf');
    const existingPdfBytes = readFileSync(templatePath);
    const pdfDoc = await PDFDocument.load(existingPdfBytes);

    // 2. Setup the font
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    const { width, height } = firstPage.getSize();

    // 3. Measure and stamp the text
    const textSize = 48; // You can make this bigger or smaller later
    const textWidth = font.widthOfTextAtSize(name, textSize);
    
    firstPage.drawText(name, {
      x: width / 2 - textWidth / 2, // This perfectly centers the text horizontally
      y: height / 2, // This puts it exactly in the middle vertically (you will likely need to adjust this!)
      size: textSize,
      font: font,
      color: rgb(0, 0, 0), // Black text
    });

    // 4. Save and send to the browser
    const pdfBytes = await pdfDoc.save();
    // Convert Uint8Array to Buffer to satisfy NextResponse BodyInit typing
    const pdfBuffer = Buffer.from(pdfBytes);
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Web3_Talents_${name.replace(/\s+/g, '_')}.pdf"`,
      },
    });

  } catch (error) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}