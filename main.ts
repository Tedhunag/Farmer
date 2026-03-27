/**
 * Water檢測 (水質監測擴展套件)
 * 整合 DFRobot EC Meter 與 Gravity Analog pH Sensor
 */
// 定義積木選單的顏色、圖示，以及內部分組順序
//% weight=100 color=#23a6d5 icon="\uf043" block="Water檢測"
//% groups="['pH 檢測', 'EC 電導率']"
namespace WaterQuality {

    // ==========================================
    // 私有輔助函式 (Private Helper) - 不會變成積木
    // 用於封裝重複的 10 次均值濾波邏輯，實踐 DRY 原則
    // ==========================================
    function getAverageRead(pin: AnalogPin): number {
        let sum = 0;
        const sampleCount = 10;
        for (let i = 0; i < sampleCount; i++) {
            sum += pins.analogReadPin(pin);
            basic.pause(5); // 讓 ADC 穩定
        }
        return sum / sampleCount;
    }


    // ==========================================
    // pH Sensor 區塊
    // ==========================================
    let phOffset: number = 0.00;

    /**
     * 設定 pH 感測器的校準偏移量
     * @param offset 偏移數值，例如: 0.15
     */
    //% block="設定 pH 校準偏移量為 $offset"
    //% offset.defl=0.00
    //% group="pH 檢測" weight=90
    export function setPHOffset(offset: number): void {
        phOffset = offset;
    }

    /**
     * 從指定腳位讀取並計算 pH 值
     * @param pin 連接 pH 模組的類比腳位
     */
    //% block="讀取 pH 值 於腳位 $pin"
    //% group="pH 檢測" weight=100
    export function readPH(pin: AnalogPin): number {
        // 呼叫共用的均值濾波函式
        let averageRaw = getAverageRead(pin);

        // 轉換為電壓 (假設基準為 3.3V)
        let voltage = (averageRaw / 1023.0) * 3.3;

        // 計算 pH 值
        let phValue = 3.5 * voltage + phOffset;

        // 數值範圍限制防呆
        if (phValue < 0.0) phValue = 0.0;
        if (phValue > 14.0) phValue = 14.0;

        return Math.round(phValue * 100) / 100;
    }


    // ==========================================
    // EC Meter 區塊
    // ==========================================
    let currentTemperature: number = 25.0;
    let ecKValue: number = 1.0; 

    /**
     * 設定當前的水溫，用於精確的 EC 溫度補償
     * @param temp 當前水溫 (攝氏)
     */
    //% block="設定水溫為 $temp °C"
    //% temp.defl=25.0
    //% group="EC 電導率" weight=90
    export function setTemperature(temp: number): void {
        currentTemperature = temp;
    }

    /**
     * 設定 EC 感測器的校準 K 值 (進階功能)
     * @param k 探頭校準係數
     */
    //% block="設定 EC 校準 K 值為 $k"
    //% k.defl=1.0
    //% group="EC 電導率" weight=80
    //% advanced=true
    export function setECCalibration(k: number): void {
        ecKValue = k;
    }

    /**
     * 從指定腳位讀取並計算 EC 值 (單位: ms/cm)
     * @param pin 連接 EC 模組的類比腳位
     */
    //% block="讀取 EC 值 (ms/cm) 於腳位 $pin"
    //% group="EC 電導率" weight=100
    export function readEC(pin: AnalogPin): number {
        // 呼叫共用的均值濾波函式
        let averageRaw = getAverageRead(pin);

        // 轉換為電壓 (mV)
        let voltage_mV = (averageRaw / 1023.0) * 3300.0;

        // 探頭未入水防呆
        if (voltage_mV < 50) {
            return 0.0;
        }

        // 溫度補償計算
        let tempCoefficient = 1.0 + 0.0185 * (currentTemperature - 25.0);
        let voltageCompensated = voltage_mV / tempCoefficient;

        // 計算 EC 值
        let ecValue = (voltageCompensated * ecKValue) / 820.0; 

        return Math.round(ecValue * 100) / 100;
    }
}
