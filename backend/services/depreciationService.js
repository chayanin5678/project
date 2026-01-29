/**
 * Depreciation Service Module (Core Service - แยกอิสระ)
 * คำนวณค่าเสื่อมราคาครุภัณฑ์แบบเส้นตรง (Straight-Line Depreciation)
 * สามารถ Unit Test ได้อย่างอิสระ
 */

class DepreciationService {
  /**
   * คำนวณค่าเสื่อมราคาต่อปี
   * @param {number} purchasePrice - ราคาซื้อ
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {number} salvageValue - มูลค่าซาก (default = 0)
   * @returns {number} ค่าเสื่อมราคาต่อปี
   */
  calculateAnnualDepreciation(purchasePrice, usefulLifeYears, salvageValue = 0) {
    if (usefulLifeYears <= 0) {
      throw new Error('Useful life years must be greater than 0');
    }
    if (purchasePrice < 0 || salvageValue < 0) {
      throw new Error('Purchase price and salvage value must be non-negative');
    }
    if (salvageValue >= purchasePrice) {
      throw new Error('Salvage value must be less than purchase price');
    }
    // สูตร: (ราคาซื้อ - มูลค่าซาก) / อายุการใช้งาน
    return (purchasePrice - salvageValue) / usefulLifeYears;
  }

  /**
   * คำนวณค่าเสื่อมราคาสะสม
   * @param {number} purchasePrice - ราคาซื้อ
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @param {number} salvageValue - มูลค่าซาก (default = 0)
   * @returns {number} ค่าเสื่อมราคาสะสม
   */
  calculateAccumulatedDepreciation(purchasePrice, usefulLifeYears, purchaseDate, salvageValue = 0) {
    const annualDepreciation = this.calculateAnnualDepreciation(purchasePrice, usefulLifeYears, salvageValue);
    const yearsUsed = this.calculateYearsUsed(purchaseDate);
    const accumulated = annualDepreciation * yearsUsed;
    
    // ค่าเสื่อมสะสมไม่เกิน (ราคาซื้อ - มูลค่าซาก)
    const maxDepreciation = purchasePrice - salvageValue;
    return Math.min(accumulated, maxDepreciation);
  }

  /**
   * คำนวณมูลค่าคงเหลือ
   * @param {number} purchasePrice - ราคาซื้อ
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @param {number} salvageValue - มูลค่าซาก (default = 0)
   * @returns {number} มูลค่าคงเหลือ
   */
  calculateCurrentValue(purchasePrice, usefulLifeYears, purchaseDate, salvageValue = 0) {
    const accumulated = this.calculateAccumulatedDepreciation(purchasePrice, usefulLifeYears, purchaseDate, salvageValue);
    const currentValue = purchasePrice - accumulated;
    
    // มูลค่าคงเหลือไม่ต่ำกว่ามูลค่าซาก
    return Math.max(currentValue, salvageValue);
  }

  /**
   * คำนวณจำนวนปีที่ใช้งานไปแล้ว
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @returns {number} จำนวนปีที่ใช้งาน (ทศนิยม)
   */
  calculateYearsUsed(purchaseDate) {
    const now = new Date();
    const purchase = new Date(purchaseDate);
    const diffTime = Math.abs(now - purchase);
    // ใช้ 365 วันต่อปี (แทน 365.25) เพื่อความแม่นยำในการคำนวณบัญชี
    const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365);
    return diffYears;
  }

  /**
   * คำนวณเปอร์เซ็นต์ค่าเสื่อม
   * @param {number} purchasePrice - ราคาซื้อ
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @param {number} salvageValue - มูลค่าซาก (default = 0)
   * @returns {number} เปอร์เซ็นต์ค่าเสื่อม (0-100)
   */
  calculateDepreciationPercentage(purchasePrice, usefulLifeYears, purchaseDate, salvageValue = 0) {
    const accumulated = this.calculateAccumulatedDepreciation(purchasePrice, usefulLifeYears, purchaseDate, salvageValue);
    const depreciableAmount = purchasePrice - salvageValue;
    const percentage = depreciableAmount > 0 ? (accumulated / depreciableAmount) * 100 : 0;
    return Math.min(percentage, 100);
  }

  /**
   * คำนวณจำนวนปีที่เหลือในการใช้งาน
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @returns {number} จำนวนปีที่เหลือ
   */
  calculateRemainingYears(usefulLifeYears, purchaseDate) {
    const yearsUsed = this.calculateYearsUsed(purchaseDate);
    const remaining = usefulLifeYears - yearsUsed;
    return Math.max(remaining, 0);
  }

  /**
   * ตรวจสอบว่าครุภัณฑ์หมดอายุการใช้งานหรือไม่
   * @param {number} usefulLifeYears - อายุการใช้งาน (ปี)
   * @param {Date} purchaseDate - วันที่ซื้อ
   * @returns {boolean} true ถ้าหมดอายุ
   */
  isFullyDepreciated(usefulLifeYears, purchaseDate) {
    const remainingYears = this.calculateRemainingYears(usefulLifeYears, purchaseDate);
    return remainingYears <= 0;
  }

  /**
   * คำนวณข้อมูลค่าเสื่อมครบถ้วน
   * @param {Object} equipment - ข้อมูลครุภัณฑ์
   * @returns {Object} ข้อมูลค่าเสื่อมครบถ้วน
   */
  calculateFullDepreciation(equipment) {
    const { purchase_price, useful_life_years, purchase_date, salvage_value = 0 } = equipment;
    
    return {
      purchasePrice: purchase_price,
      usefulLifeYears: useful_life_years,
      salvageValue: salvage_value,
      annualDepreciation: this.calculateAnnualDepreciation(purchase_price, useful_life_years, salvage_value),
      accumulatedDepreciation: this.calculateAccumulatedDepreciation(purchase_price, useful_life_years, purchase_date, salvage_value),
      currentValue: this.calculateCurrentValue(purchase_price, useful_life_years, purchase_date, salvage_value),
      yearsUsed: this.calculateYearsUsed(purchase_date),
      remainingYears: this.calculateRemainingYears(useful_life_years, purchase_date),
      depreciationPercentage: this.calculateDepreciationPercentage(purchase_price, useful_life_years, purchase_date, salvage_value),
      isFullyDepreciated: this.isFullyDepreciated(useful_life_years, purchase_date)
    };
  }
}

module.exports = new DepreciationService();
