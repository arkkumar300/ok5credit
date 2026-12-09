
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import ApiService from './ApiServices';
import { Alert } from 'react-native';

const exportDataAsPDF = async (data, fileName) => {
  const isRTL = false;

  try {
    if (!data || data.length === 0) {
      Alert.alert('No data available to export');
      return;
    }

    /* =======================
       FETCH USER DETAILS
    ======================= */
    const userData = await AsyncStorage.getItem('userData');
    const userId = JSON.parse(userData)?.id;

    const response = await ApiService.get(`/user/${userId}`);
    const userDetails = response?.data;

    if (!userDetails) {
      Alert.alert('User details not found');
      return;
    }

    /* =======================
       MAP USER DETAILS
    ======================= */
    const companyName = userDetails.businessName || '';
    const companyLogo = userDetails.photo || '';
    const companyAddress = userDetails.address || '';
    const gstNumber = userDetails.GST || '';

    const invoiceNumber = `REP-${Date.now()}`;
    const invoiceDate = new Date().toLocaleDateString('en-GB');

    /* =======================
       TABLE HEADERS & ROWS
       ONLY REQUIRED FIELDS
    ======================= */
    const tableHeaders = [
      'ID',
      'Name',
      'Nick Name',
      'Mobile',
      'Current Balance',
      'Due Date',
    ];

    const tableHeaderHTML = tableHeaders
      .map(key => `<th>${key}</th>`)
      .join('');

    const tableRows = data
      .map(row => {
        return `
          <tr>
            <td>${row.id ?? ''}</td>
            <td>${row.Name ?? row.name ?? ''}</td>
            <td>${row.nickName ?? ''}</td>
            <td>${row.mobile ?? ''}</td>
            <td>${row.currentBalance ?? ''}</td>
            <td>${row.dueDate ?? ''}</td>
          </tr>
        `;
      })
      .join('');

    /* =======================
       HTML TEMPLATE
    ======================= */
    const html = `
    <html dir="${isRTL ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="utf-8" />
        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            margin: 20px;
            color: #1e293b;
            background: #ffffff;
          }

          .header {
            margin-bottom: 12px;
          }

          .header-table {
            width: 100%;
            border-collapse: collapse;
          }

          .header-table td {
            border: none;
            vertical-align: middle;
          }

          .logo {
            width: 70px;
            height: 70px;
            object-fit: contain;
          }

          .company-name {
            font-size: 22px;
            font-weight: bold;
            color: #0f172a;
          }

          .company-meta {
            font-size: 11px;
            margin-top: 5px;
            line-height: 1.5;
            color: #64748b;
          }

          .separator {
            border-top: 2px solid #1e293b;
            margin: 15px 0;
          }

          .invoice-info {
            width: 100%;
            font-size: 11px;
            margin-bottom: 15px;
            border-collapse: collapse;
          }

          .invoice-info td {
            padding: 6px 0;
            border: none;
            color: #475569;
          }

          .report-title {
            text-align: center;
            font-size: 20px;
            font-weight: bold;
            color: #0f172a;
            margin: 18px 0;
          }

          .summary {
            width: 100%;
            margin-bottom: 15px;
            border-collapse: collapse;
          }

          .summary td {
            background: #f1f5f9;
            border: 1px solid #e2e8f0;
            padding: 12px;
            text-align: center;
          }

          .summary-label {
            font-size: 10px;
            color: #64748b;
            margin-bottom: 5px;
          }

          .summary-value {
            font-size: 18px;
            font-weight: bold;
            color: #0f172a;
          }

          table.data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }

          table.data-table th,
          table.data-table td {
            border: 1px solid #e2e8f0;
            padding: 8px 6px;
            text-align: ${isRTL ? 'right' : 'left'};
          }

          table.data-table th {
            background-color: #1e293b;
            color: #ffffff;
            font-weight: bold;
            padding: 10px 6px;
          }

          table.data-table tr:nth-child(even) td {
            background-color: #f8fafc;
          }

          .balance {
            font-weight: bold;
            color: #0f172a;
          }

          .footer {
            margin-top: 20px;
            border-top: 1px solid #e2e8f0;
            padding-top: 10px;
            text-align: center;
            font-size: 9px;
            color: #94a3b8;
          }

          @page {
            margin: 20px;
          }
        </style>
      </head>

      <body>

        <!-- HEADER -->
        <div class="header">
          <table class="header-table">
            <tr>
              <!-- LOGO -->
              <td style="width:20%; text-align:left;">
                ${
                  companyLogo
                    ? `<img src="${companyLogo}" class="logo" />`
                    : ''
                }
              </td>

              <!-- COMPANY INFO -->
              <td style="width:60%; text-align:center;">
                <div class="company-name">
                  ${companyName}
                </div>

                <div class="company-meta">
                  ${companyAddress ? `${companyAddress}<br/>` : ''}
                  ${gstNumber ? `GST: ${gstNumber}` : ''}
                </div>
              </td>

              <!-- EMPTY SPACE -->
              <td style="width:20%;"></td>
            </tr>
          </table>
        </div>

        <div class="separator"></div>

        <!-- REPORT INFORMATION -->
        <table class="invoice-info">
          <tr>
            <td>
              <strong>Report No:</strong> ${invoiceNumber}
            </td>

            <td style="text-align:${isRTL ? 'left' : 'right'}">
              <strong>Date:</strong> ${invoiceDate}
            </td>
          </tr>
        </table>

        <!-- REPORT TITLE -->
        <h3 class="report-title">
          ${fileName}
        </h3>

        <!-- SUMMARY -->
        <table class="summary">
          <tr>
            <td>
              <div class="summary-label">TOTAL RECORDS</div>
              <div class="summary-value">${data.length}</div>
            </td>

            <td>
              <div class="summary-label">TOTAL CURRENT BALANCE</div>
              <div class="summary-value">
                ₹ ${data.reduce((total, row) => total + (Number(row.currentBalance) || 0), 0).toLocaleString('en-IN')}
              </div>
            </td>
          </tr>
        </table>

        <!-- DATA TABLE -->
        <table class="data-table">
          <thead>
            <tr>
              ${tableHeaderHTML}
            </tr>
          </thead>

          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <!-- FOOTER -->
        <div class="footer">
          Generated by ${companyName}
          <br/>
          Thank you for your business.
        </div>

      </body>
    </html>
    `;

    /* =======================
       CREATE & SHARE PDF
    ======================= */
    const { uri } = await Print.printToFileAsync({ html });

    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Share ${fileName}.pdf`,
      UTI: 'com.adobe.pdf',
    });

  } catch (error) {
    console.error('❌ PDF Export Error:', error);
    Alert.alert('Failed to export PDF');
  }
};

export default exportDataAsPDF;
