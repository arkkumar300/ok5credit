
import * as Print from 'expo-print';

const billPDF = async (
  userDetails,
  customerInfo,
  bill,
  items,
  charges,
  totalAmount
) => {
  try {
    // Validate input data
    items = Array.isArray(items) ? items : [];
    charges = Array.isArray(charges) ? charges : [];

    const currentDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    // ---------------- ITEMS ----------------
    const itemsHtml = items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B;">
          ${item.name || item.itemName || '-'}
        </td>
        <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B; text-align: center;">
          ${item.quantity || 0}
        </td>
        <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B; text-align: right;">
          ₹${(Number(item.price) || 0).toFixed(2)}
        </td>
        <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B; text-align: right; font-weight: 500;">
          ₹${((Number(item.price) || 0) * (Number(item.quantity) || 0)).toFixed(2)}
        </td>
      </tr>
    `).join('');

    // ---------------- EXTRA CHARGES ----------------
    const chargesHtml = charges.map(item => {
      const value = item.discountType === 'amount'
        ? `₹ ${item.enteredValue}`
        : `${item.enteredValue}%`;

      const sign = item.type === 'charge' ? '+' : '-';

      return `
        <tr>
          <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B; text-transform: capitalize;">
            ${item.type || '-'}
          </td>

          <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B;">
            ${item.name || '-'}
          </td>

          <td style="padding: 10px; border: 1px solid #E2E8F0; color: #1E293B; text-align: center;">
            <span style="
              background: ${item.type === 'charge' ? '#E8F5E9' : '#FEE2E2'};
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 12px;
              font-weight: 500;
              color: ${item.type === 'charge' ? '#0A4D3C' : '#EF4444'};
            ">
              ${value}
            </span>
          </td>

          <td style="
            padding: 10px;
            border: 1px solid #E2E8F0;
            text-align: right;
            font-weight: 500;
            color: ${item.type === 'charge' ? '#0A4D3C' : '#EF4444'};
          ">
            ${sign} ₹${(parseFloat(item.finalAmount) || 0).toFixed(2)}
          </td>
        </tr>
      `;
    }).join('');

    // ---------------- CALCULATIONS ----------------
    const itemsTotal = items.reduce((sum, item) => {
      return sum +
        ((Number(item.price) || 0) * (Number(item.quantity) || 0));
    }, 0);

    const chargesTotal = charges.reduce((sum, item) => {
      const amount = parseFloat(item.finalAmount) || 0;

      return item.type === 'charge'
        ? sum + amount
        : sum - amount;
    }, 0);

    // ---------------- HTML CONTENT ----------------
    const htmlContent = `
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">

        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            font-family: Arial, Helvetica, sans-serif;
            padding: 30px;
            background: #F8FAFC;
            color: #1E293B;
          }

          .bill-container {
            max-width: 800px;
            margin: 0 auto;
            background: #FFFFFF;
            border-radius: 16px;
            overflow: hidden;
          }

          .bill-content {
            padding: 30px;
          }

          .header-section {
            text-align: center;
            margin-bottom: 24px;
          }

          .company-name {
            color: #0A4D3C;
            font-size: 32px;
            font-weight: 800;
            margin-bottom: 4px;
          }

          .company-tagline {
            color: #64748B;
            font-size: 12px;
            letter-spacing: 1px;
            margin-bottom: 16px;
            text-transform: uppercase;
          }

          .business-name {
            color: #1E293B;
            font-size: 20px;
            font-weight: 600;
            margin: 16px 0 8px;
            text-transform: capitalize;
            padding-top: 16px;
            border-top: 1px dashed #E2E8F0;
          }

          .business-detail {
            color: #64748B;
            font-size: 14px;
            line-height: 1.6;
            margin-bottom: 4px;
          }

          .divider {
            height: 2px;
            background: #0A4D3C;
            margin: 24px 0;
          }

          .customer-section {
            background: #F8FAFC;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 24px;
            border: 1px solid #E2E8F0;
          }

          .customer-name {
            color: #0A4D3C;
            font-size: 20px;
            font-weight: 700;
            margin-bottom: 8px;
            text-transform: capitalize;
          }

          .info-row {
            color: #64748B;
            font-size: 14px;
            margin-bottom: 4px;
          }

          .bill-info {
            display: flex;
            justify-content: space-between;
            background: #F8FAFC;
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 24px;
            border: 1px solid #E2E8F0;
          }

          .bill-info-label {
            color: #64748B;
            font-size: 13px;
          }

          .bill-info-value {
            color: #0A4D3C;
            font-weight: 600;
            font-size: 14px;
          }

          .table-title {
            color: #0A4D3C;
            font-size: 18px;
            font-weight: 700;
            margin-bottom: 16px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 24px;
          }

          th {
            background: #0A4D3C;
            color: #FFFFFF;
            font-weight: 600;
            font-size: 13px;
            padding: 12px 10px;
            text-align: left;
          }

          td {
            padding: 12px 10px;
            border-bottom: 1px solid #E2E8F0;
            background: #FFFFFF;
            font-size: 13px;
          }

          .summary-section {
            background: #F8FAFC;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid #E2E8F0;
          }

          .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px dashed #E2E8F0;
          }

          .summary-label {
            color: #64748B;
            font-size: 14px;
          }

          .summary-value {
            color: #1E293B;
            font-weight: 500;
            font-size: 14px;
          }

          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 16px 0 8px;
            border-top: 2px solid #0A4D3C;
            margin-top: 8px;
          }

          .total-label {
            color: #0A4D3C;
            font-size: 18px;
            font-weight: 700;
          }

          .total-value {
            color: #0A4D3C;
            font-size: 24px;
            font-weight: 800;
          }

          .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #E2E8F0;
            color: #94A3B8;
            font-size: 12px;
          }

          @media print {
            body {
              background: white;
              padding: 0;
            }
          }
        </style>
      </head>

      <body>
        <div class="bill-container">
          <div class="bill-content">

            <!-- COMPANY HEADER -->
            <div class="header-section">
              <h1 class="company-name">AQUA CREDIT</h1>

              <div class="company-tagline">
                Digital Khata • Smart Business
              </div>

              <h2 class="business-name">
                ${userDetails?.name || 'Business Name'}
              </h2>

              ${userDetails?.address ? `
                <div class="business-detail">
                  ${(userDetails.address || '').replace(/\n/g, '<br/>')}
                </div>
              ` : ''}

              <div class="business-detail">
                📞 ${userDetails?.mobile || 'N/A'}
              </div>
            </div>

            <div class="divider"></div>

            <!-- CUSTOMER DETAILS -->
            <div class="customer-section">
              <h2 class="customer-name">
                ${customerInfo?.name || 'Customer Name'}
              </h2>

              ${customerInfo?.address ? `
                <div class="info-row">
                  📍 ${(customerInfo.address || '').replace(/\n/g, '<br/>')}
                </div>
              ` : ''}

              <div class="info-row">
                📞 ${customerInfo?.mobile || 'N/A'}
              </div>
            </div>

            <!-- BILL INFO -->
            <div class="bill-info">
              <div>
                <span class="bill-info-label">Bill No:</span>
                <span class="bill-info-value">
                  ${bill || 'N/A'}
                </span>
              </div>

              <div>
                <span class="bill-info-label">Date:</span>
                <span class="bill-info-value">
                  ${currentDate}
                </span>
              </div>
            </div>

            <!-- ITEMS TABLE -->
            <h3 class="table-title">📦 Items</h3>

            <table>
              <thead>
                <tr>
                  <th style="text-align: left;">Item Name</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Rate (₹)</th>
                  <th style="text-align: right;">Total (₹)</th>
                </tr>
              </thead>

              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <!-- EXTRA CHARGES -->
            ${charges.length > 0 ? `
              <h3 class="table-title" style="margin-top: 30px;">
                💰 Extra Charges & Discounts
              </h3>

              <table>
                <thead>
                  <tr>
                    <th style="text-align: left;">Type</th>
                    <th style="text-align: left;">Name</th>
                    <th style="text-align: center;">Value</th>
                    <th style="text-align: right;">Amount (₹)</th>
                  </tr>
                </thead>

                <tbody>
                  ${chargesHtml}
                </tbody>
              </table>
            ` : ''}

            <!-- SUMMARY -->
            <div class="summary-section">

              <div class="summary-row">
                <span class="summary-label">Items Subtotal</span>
                <span class="summary-value">
                  ₹ ${itemsTotal.toFixed(2)}
                </span>
              </div>

              ${charges.length > 0 ? `
                <div class="summary-row">
                  <span class="summary-label">
                    Charges & Discounts
                  </span>

                  <span class="summary-value"
                    style="color: ${chargesTotal >= 0 ? '#0A4D3C' : '#EF4444'};">
                    ${chargesTotal >= 0 ? '+' : '-'}₹ ${Math.abs(chargesTotal).toFixed(2)}
                  </span>
                </div>
              ` : ''}

              <div class="total-row">
                <span class="total-label">Grand Total</span>

                <span class="total-value">
                  ₹ ${(parseFloat(totalAmount) || 0).toFixed(2)}
                </span>
              </div>

            </div>

            <!-- FOOTER -->
            <div class="footer">
              <p>Thank you for your business!</p>

              <p style="margin-top: 4px;">
                This is a computer generated invoice from Aqua Credit
              </p>

              <p style="margin-top: 8px; font-size: 10px;">
                Powered by Aqua Credit • Digital Khata Solution
              </p>
            </div>

          </div>
        </div>
      </body>
      </html>
    `;

    // ---------------- GENERATE PDF ----------------
    const result = await Print.printToFileAsync({
      html: htmlContent,
      base64: false,
    });

    if (!result?.uri) {
      throw new Error('PDF file was not created.');
    }

    const fileName = `aqua-credit-bill-${Date.now()}.pdf`;

    return {
      uri: result.uri,
      name: fileName,
      type: 'application/pdf',
    };

  } catch (error) {
    console.error('PDF generation failed:', error);
    throw error;
  }
};

export default billPDF;
